const MAX_SIDE = 1280

export const PHOTO_TYPES = "image/jpeg,image/png,image/webp"

/** Makes a phone photo small enough to send quickly. Rejects when the browser cannot read the file. */
export async function shrinkPhoto(file: File): Promise<string> {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  const context = canvas.getContext("2d")
  if (!context) throw new Error("This browser cannot draw the photo")
  context.fillStyle = "#fff" // a transparent PNG would turn black as a JPEG
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return canvas.toDataURL("image/jpeg", 0.82)
}
