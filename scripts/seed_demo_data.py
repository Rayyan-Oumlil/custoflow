"""Print SQL that replaces the demo template every new visitor gets a copy of.

Every person, order and conversation here is invented. Only workspace 'seed' changes;
visitors who already have a copy keep it:

    python scripts/seed_demo_data.py | psql -v ON_ERROR_STOP=1 -U postgres -d custoflow
"""
import json
from datetime import datetime, timedelta, timezone

# Dates are relative to the day of seeding, so the demo never looks stale
NOW = datetime.now(timezone.utc).replace(tzinfo=None).replace(second=0, microsecond=0) - timedelta(minutes=20)


def ago(days: float = 0, minutes: float = 0) -> datetime:
    return NOW - timedelta(days=days, minutes=minutes)


# order_id, customer_id, status, [(item, quantity, price)], ordered days ago, delivery in days, tracking
ORDERS = [
    ("48213", "cust_001", "delivering", [("Sony WH-1000XM5 headphones", 1, 449.99)], 4, 1, "1Z84F2A90312"),
    ("47102", "cust_001", "delivered", [("Anker 65W USB-C charger", 1, 59.99), ("USB-C cable 2 m", 2, 14.99)], 31, -26, "1Z84F2A88110"),
    ("48377", "cust_002", "processing", [("Herman Miller Sayl chair", 1, 895.00)], 2, 6, None),
    ("47955", "cust_003", "delivered", [("Keychron K8 Pro keyboard", 1, 139.00)], 9, -4, "CP7730912884"),
    ("48109", "cust_004", "delivery_soon", [("LG 27-inch 4K monitor", 1, 429.99), ("Monitor arm", 1, 64.99)], 6, 0, "1Z84F2A89920"),
    ("48290", "cust_005", "delivering", [("Logitech MX Master 3S mouse", 1, 129.99)], 3, 2, "CP7730955120"),
    ("47688", "cust_006", "delivered", [("Breville Bambino espresso machine", 1, 399.95)], 16, -10, "1Z84F2A86003"),
    ("48401", "cust_007", "processing", [("Kindle Paperwhite", 1, 179.99), ("Leather cover", 1, 39.99)], 1, 5, None),
    ("48022", "cust_008", "cancelled", [("Dyson V8 vacuum", 1, 449.00)], 8, None, None),
    ("48155", "cust_009", "delivering", [("Osprey Daylite backpack", 1, 85.00)], 5, 1, "CP7730941007"),
    ("47840", "cust_010", "delivered", [("Philips Hue starter kit", 1, 189.99)], 12, -7, "1Z84F2A87544"),
    ("48330", "cust_011", "processing", [("Standing desk frame", 1, 329.00), ("Bamboo desktop", 1, 149.00)], 2, 8, None),
    ("47599", "cust_012", "delivered", [("Garmin Forerunner 265", 1, 599.99)], 19, -14, "1Z84F2A85218"),
]

NAMES = {
    "cust_001": "Maya Tremblay", "cust_002": "Daniel Okafor", "cust_003": "Sofia Marchetti",
    "cust_004": "Liam Gagnon", "cust_005": "Priya Raman", "cust_006": "Thomas Bergeron",
    "cust_007": "Amira Haddad", "cust_008": "Noah Fischer", "cust_009": "Chloé Lavoie",
    "cust_010": "Marcus Bell", "cust_011": "Yuki Tanaka", "cust_012": "Isabelle Roy",
}

# slug, customer_id, topic, days ago, closed, rating, [(role, agent, text)]
CHATS = [
    ("maya_track", "cust_001", "Where are my headphones?", 0.02, False, None, [
        ("user", None, "Hi, it's Maya. Any idea where my headphones are? Order 48213."),
        ("assistant", "order_agent", "Hi Maya. Order 48213 (Sony WH-1000XM5) has shipped, tracking number 1Z84F2A90312. It's expected tomorrow."),
        ("user", None, "Perfect, I need them for a flight on Friday."),
        ("assistant", "orchestrator", "You should have them well before then. If they haven't arrived by tomorrow evening, message me and I'll open a ticket."),
    ]),
    ("daniel_chair", "cust_002", "Change delivery address", 0.2, False, None, [
        ("user", None, "I moved last week. Can I change the address on the chair order?"),
        ("assistant", "order_agent", "Your Sayl chair (order 48377) is still processing, so a change is possible. A team member needs to confirm it, so I can open a ticket with your new address."),
        ("user", None, "Yes please. 4210 rue Saint-Denis, apt 3, Montreal."),
        ("assistant", "escalation_agent", "Done. I've opened a high-priority ticket with the new address so it's updated before the chair ships."),
    ]),
    ("sofia_keys", "cust_003", "Keyboard key stuck", 0.9, False, None, [
        ("user", None, "The spacebar on my new keyboard sticks. It's been four days."),
        ("assistant", "order_agent", "Sorry about that, Sofia. Order 47955 was delivered 4 days ago, so you're inside the 30-day return window. I can open a ticket for a replacement."),
        ("user", None, "A replacement would be great, not a refund."),
        ("assistant", "escalation_agent", "I've opened a ticket asking for a replacement Keychron K8 Pro. The team will email you a return label."),
    ]),
    ("liam_angry", "cust_004", "Monitor still not here", 0.1, False, None, [
        ("user", None, "My monitor was supposed to be here this morning. I took the day off for this."),
        ("assistant", "order_agent", "I understand the frustration, Liam. Order 48109 is marked as delivery soon, due today, tracking 1Z84F2A89920."),
        ("user", None, "This is really unacceptable. I need it urgently and I want to talk to a person."),
        ("assistant", "escalation_agent", "I've created an urgent ticket so a team member can contact the carrier for you."),
        ("assistant", "human_agent", "Hi Liam, this is Alex from the support team. The driver confirms your parcel is on the truck, expected between 2 and 5 pm. I'll check back at 5."),
    ]),
    ("priya_return", "cust_005", "Return policy question", 1.3, True, 5, [
        ("user", None, "If the mouse doesn't fit my hand, can I send it back?"),
        ("assistant", "faq_agent", "Yes. You can return it within 30 days of purchase if it's unused, in its original packaging, with all tags. Refunds take 5 to 7 business days once we receive it."),
        ("user", None, "Great, thank you!"),
        ("assistant", "orchestrator", "You're welcome, Priya. Enjoy the mouse."),
    ]),
    ("thomas_refund", "cust_006", "Refund for leaking machine", 2.1, False, 2, [
        ("user", None, "The espresso machine leaks from the bottom. I want my money back."),
        ("assistant", "order_agent", "Sorry, Thomas. Order 47688 was delivered 10 days ago, so it qualifies for a return. I can open a refund ticket for $399.95."),
        ("user", None, "Do it. Honestly disappointed, it was a gift."),
        ("assistant", "escalation_agent", "I've opened a refund ticket and noted it was a gift. The team will send a prepaid return label."),
    ]),
    ("amira_cover", "cust_007", "Add a gift note", 0.6, True, 4, [
        ("user", None, "Can you add a gift note to my Kindle order? It's for my dad."),
        ("assistant", "order_agent", "Of course. What should the note say?"),
        ("user", None, "Joyeux anniversaire papa, bonne lecture !"),
        ("assistant", "order_agent", "Added to order 48401. It's still processing, so the note will ship with it."),
    ]),
    ("noah_cancel", "cust_008", "Cancelled vacuum refund", 3.2, True, 4, [
        ("user", None, "I cancelled my vacuum order. When do I get the refund?"),
        ("assistant", "order_agent", "Order 48022 is cancelled. Refunds take 5 to 7 business days and go back to your original payment method."),
        ("user", None, "Ok good."),
        ("assistant", "orchestrator", "If it isn't on your statement after 7 business days, message me and I'll have the team check it."),
    ]),
    ("chloe_fr", "cust_009", "Délai de livraison", 1.0, True, 5, [
        ("user", None, "Bonjour, quand est-ce que mon sac à dos va arriver ?"),
        ("assistant", "order_agent", "Bonjour Chloé. La commande 48155 a été expédiée (suivi CP7730941007). La livraison est prévue demain."),
        ("user", None, "Super, merci beaucoup."),
        ("assistant", "orchestrator", "Avec plaisir, bonne journée !"),
    ]),
    ("marcus_setup", "cust_010", "Lights won't pair", 4.0, True, 5, [
        ("user", None, "Two of my Hue bulbs won't pair with the bridge."),
        ("assistant", "faq_agent", "Try this: switch the lamp off and on, keep the bulb within a metre of the bridge, then search again in the Hue app."),
        ("user", None, "That worked, both showed up."),
        ("assistant", "orchestrator", "Glad to hear it, Marcus."),
    ]),
    ("yuki_desk", "cust_011", "Desk shipping in two boxes?", 1.7, True, 4, [
        ("user", None, "Will the desk frame and top arrive together?"),
        ("assistant", "order_agent", "They're both on order 48330, which is still processing. I can't see yet whether they'll ship in one box or two."),
        ("user", None, "Fine, just let me know when it ships."),
        ("assistant", "orchestrator", "You can ask me any time and I'll give you the tracking details once they appear."),
    ]),
    ("isabelle_charge", "cust_012", "Charged twice", 0.4, False, 1, [
        ("user", None, "I was charged twice for my watch. 599.99 two times on my card."),
        ("assistant", "order_agent", "That's worrying, Isabelle. I only see one order, 47599, for $599.99. A team member needs to check the payment, so I can open an urgent ticket."),
        ("user", None, "Yes, urgently please. This is a lot of money."),
        ("assistant", "escalation_agent", "I've opened an urgent billing ticket. The team will check both charges with the payment provider."),
    ]),
    ("maya_charger", "cust_001", "Charger warranty", 6.1, True, 5, [
        ("user", None, "Is there a warranty on the Anker charger?"),
        ("assistant", "faq_agent", "Electronics carry the manufacturer's warranty. For a fault in the first 30 days you can also return it to us."),
    ]),
    ("liam_ship", "cust_004", "Shipping options", 5.2, True, 4, [
        ("user", None, "How fast can you ship to Gatineau?"),
        ("assistant", "faq_agent", "Standard shipping takes 5 to 7 business days, express 2 to 3, and overnight arrives the next business day."),
    ]),
]

# chat slug, status, priority, issue
TICKETS = [
    ("daniel_chair", "open", "high", "Change delivery address on order 48377 before it ships"),
    ("sofia_keys", "in_progress", "normal", "Replacement for sticking spacebar, order 47955"),
    ("liam_angry", "in_progress", "urgent", "Monitor not delivered on the promised day, order 48109"),
    ("thomas_refund", "open", "high", "Refund for leaking espresso machine, order 47688 ($399.95)"),
    ("isabelle_charge", "open", "urgent", "Possible double charge of $599.99 on order 47599"),
    ("noah_cancel", "resolved", "low", "Confirm refund timing for cancelled order 48022"),
    ("marcus_setup", "resolved", "low", "Hue bulbs not pairing with bridge"),
]

# order, customer, amount, status, days since requested, reason
REFUNDS = [
    ("47688", "cust_006", 399.95, "pending", 2.1, "The espresso machine leaks from the bottom"),
    ("48022", "cust_008", 449.00, "processed", 3.2, "Cancelled before it shipped"),
]


def sql(value) -> str:
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, (dict, list)):
        value = json.dumps(value, ensure_ascii=False)
    return "'" + str(value).replace("'", "''") + "'"


def insert(table: str, **row) -> str:
    row = {"workspace": "seed", **row}
    return f"INSERT INTO {table} ({', '.join(row)}) VALUES ({', '.join(map(sql, row.values()))});"


def order_rows():
    for order_id, customer, status, items, ordered, eta, tracking in ORDERS:
        yield insert(
            "orders",
            order_id=order_id, customer_id=customer, status=status,
            total=round(sum(q * p for _, q, p in items), 2),
            items=[{"name": n, "quantity": q, "price": p} for n, q, p in items],
            notes=[], tracking_number=tracking,
            estimated_delivery=None if eta is None else str((NOW + timedelta(days=eta)).date()),
            created_at=ago(ordered), updated_at=ago(min(ordered, 1)),
        )


def chat_rows():
    for index, (slug, customer, topic, days, closed, rating, turns) in enumerate(CHATS):
        session, user = f"session_{slug}", f"user_{customer}"
        times = [ago(days) - timedelta(minutes=2 * (len(turns) - i)) for i in range(len(turns))]
        yield insert(
            "sessions", session_id=session, user_id=user, customer_id=customer,
            name=f"{NAMES[customer]} · {topic}", created_at=times[0], updated_at=times[-1],
            message_count=len(turns), is_active=not closed,
        )
        for turn, ((role, agent, text), at) in enumerate(zip(turns, times)):
            metadata = {}
            if agent == "human_agent":
                metadata = {"agent_used": agent, "is_human_agent": True}
            elif agent:
                metadata = {"agent": agent, "response_time": round(3 + (index + turn) % 7 * 1.1, 1)}
            yield insert("messages", user_id=user, session_id=session, role=role,
                         content=text, metadata=metadata, timestamp=at)
        if rating:
            yield insert(
                "feedback", feedback_id=f"fb_{slug}", session_id=session, user_id=user,
                feedback_type="rating", rating=rating,
                agent_used=next(a for _, a, _ in turns if a), created_at=times[-1], updated_at=times[-1],
            )


def ticket_rows():
    chats = {chat[0]: chat for chat in CHATS}
    for number, (slug, status, priority, issue) in enumerate(TICKETS):
        _, customer, _, days, *_ = chats[slug]
        yield insert(
            "tickets", ticket_id=f"TICKET-{0x3A91C0 + number * 7919:08X}", customer_id=customer,
            user_id=f"user_{customer}", session_id=f"session_{slug}", issue=issue,
            priority=priority, status=status, created_at=ago(days), updated_at=ago(days),
        )


def refund_rows():
    for order_id, customer, amount, status, days, reason in REFUNDS:
        yield insert(
            "refunds", refund_id=f"REFUND-{order_id}", order_id=order_id, customer_id=customer, amount=amount,
            reason=reason, status=status, created_at=ago(days), updated_at=ago(days),
        )


def main() -> None:
    print("BEGIN;")
    print("DELETE FROM workspaces WHERE id = 'seed';")
    print("INSERT INTO workspaces (id) VALUES ('seed');")
    for row in [*order_rows(), *chat_rows(), *ticket_rows(), *refund_rows()]:
        print(row)
    print("COMMIT;")


if __name__ == "__main__":
    main()
