const MAX_SIDE = 1920;
const QUALITY = 0.85;

function toBlob(canvas: HTMLCanvasElement, type: string) {
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, QUALITY)
  );
}

// ย่อรูปเป็น WebP ในเครื่องผู้ใช้ก่อนส่ง และตัดข้อมูลในไฟล์ เช่น พิกัดที่ถ่าย ออกไปด้วย
export async function resizeImage(file: File) {
  const url = URL.createObjectURL(file);

  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const scale = Math.min(
      1,
      MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight)
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas unavailable");

    // JPEG ไม่มีพื้นใส
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    // browser ที่สร้าง WebP ไม่ได้ (เช่น Safari) จะคืน PNG ซึ่งไฟล์ใหญ่ จึงใช้ JPEG แทน
    let blob = await toBlob(canvas, "image/webp");
    if (blob?.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg");
    if (!blob) throw new Error("resize failed");

    const name = blob.type === "image/webp" ? "drink.webp" : "drink.jpg";
    return new File([blob], name, { type: blob.type });
  } finally {
    URL.revokeObjectURL(url);
  }
}
