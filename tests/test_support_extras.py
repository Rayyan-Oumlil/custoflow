"""Photos and topics: the parts that need neither a database nor a model."""
import base64
import io

import pytest
from PIL import Image

from utils import insights, photos


def data_url(size=(40, 30), fmt="PNG", **options) -> str:
    out = io.BytesIO()
    Image.new("RGB", size, "red").save(out, fmt, **options)
    return f"data:image/{fmt.lower()};base64," + base64.b64encode(out.getvalue()).decode()


def test_a_photo_becomes_a_small_jpeg_without_its_metadata():
    exif = Image.Exif()
    exif[0x010E] = "taken at home"
    cleaned = photos.clean(data_url((3000, 1500), "JPEG", exif=exif))
    image = Image.open(io.BytesIO(cleaned))
    assert (image.format, image.size) == ("JPEG", (1280, 640))
    assert not image.getexif() and b"taken at home" not in cleaned


@pytest.mark.parametrize("value", [
    "", "hello", "data:text/html;base64,PGI+", "data:image/svg+xml;base64,PHN2Zz4=",
    "data:image/png;base64,AAAA", data_url(fmt="PNG")[:-60] + "AAAA", data_url((9000, 9000), "PNG"),
])
def test_anything_else_is_refused(value):
    with pytest.raises(ValueError):
        photos.clean(value)


def test_the_ai_reads_the_photo_as_text():
    assert photos.with_photo("hi", None) == "hi"
    assert "cracked screen" in photos.with_photo("hi", {"photo": "a", "photo_shows": "A cracked screen."})


@pytest.mark.parametrize("text, topic", [
    ("Where are my headphones??", "delivery"), ("Où est ma commande ?", "delivery"),
    ("I need to change my delivery address.", "address"), ("Je dois changer mon adresse de livraison.", "address"),
    ("I was charged twice for my watch.", "payment"), ("My parcel arrived damaged, I want my money back", "damaged"),
    ("J'aimerais faire un retour.", "return"), ("If it doesn't fit, can I send it back?", "return"),
    ("I'd like to talk to a person.", "person"), ("Is there a warranty on the Anker charger?", "other"),
])
def test_topics(text, topic):
    assert insights.topic_of([text]) == topic


def test_a_greeting_does_not_hide_the_topic():
    assert insights.topic_of(["Hello", "where is my parcel"]) == "delivery"
