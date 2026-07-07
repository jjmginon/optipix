import sharp from "sharp";

export default async (req) => {
    const { base64string, name, extension } = await req.json();
    const filename = `${name}.${extension}`;

    try {
        const imageBuffer = Buffer.from(base64string, "base64");

        const compressor = sharp(imageBuffer);
        const newImgBuffer = extension === "png"
            ? await compressor.png({ quality: 60, palette: true }).toBuffer()
            : await compressor.jpeg({ quality: 60 }).toBuffer();

        const filesize = newImgBuffer.length;
        const base64CompString = newImgBuffer.toString("base64");

        return new Response(JSON.stringify({ base64CompString, filename, filesize }), {
            status: 200,
            headers: { "Content-Type": "application/json" }
        });
    } catch (err) {
        return new Response(JSON.stringify({ error: "File error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" }
        });
    }
};