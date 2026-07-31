const fs = require("fs");

async function main() {
  if (process.argv.length < 3) {
    console.error(
      "Please provide the path to the image file as a command-line argument.",
    );
    return;
  }

  const imagePath = process.argv[2];
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    console.error("GROQ_API_KEY environment variable is not set.");
    return;
  }

  try {
    const imageBuffer = fs.readFileSync(imagePath);
    const base64ImageString = imageBuffer.toString("base64");

    // Format the image as a data URL
    const mimeType = imagePath.endsWith(".png")
      ? "image/png"
      : imagePath.endsWith(".jpg") || imagePath.endsWith(".jpeg")
        ? "image/jpeg"
        : "application/octet-stream";
    const dataUrl = `data:${mimeType};base64,${base64ImageString}`;

    const messageForVision = {
      role: "user",
      content: [
        { type: "text", text: "Extract all the text from this image." },
        { type: "image_url", image_url: { url: dataUrl } },
      ],
    };

    const requestBodyVision = {
      model: "llama-3.2-11b-vision-preview",
      messages: [messageForVision],
      temperature: 0,
      max_tokens: 7000,
    };

    const responseVision = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(requestBodyVision),
      },
    );

    if (!responseVision.ok) {
      const errorText = await responseVision.text();
      throw new Error(
        `HTTP error! status: ${responseVision.status}, details: ${errorText}`,
      );
    }

    const dataVision = await responseVision.json();
    const extractedText = dataVision.choices[0].message.content;

    const messageForQwen = {
      role: "user",
      content: extractedText,
    };

    const requestBodyQwen = {
      model: "qwen-qwq-32b",
      messages: [messageForQwen],
      temperature: 0,
      max_tokens: 6000,
    };

    const responseQwen = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(requestBodyQwen),
      },
    );

    if (!responseQwen.ok) {
      const errorText = await responseQwen.text();
      throw new Error(
        `HTTP error! status: ${responseQwen.status}, details: ${errorText}`,
      );
    }

    const dataQwen = await responseQwen.json();
    const finalAnswer = dataQwen.choices[0].message.content;

    console.log(finalAnswer);
  } catch (error) {
    console.error(error);
  }
}

main();
