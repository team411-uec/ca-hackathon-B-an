const key = process.env.SAKURA_AI_ENGINE_API_KEY;
if (!key) {
  throw new Error("SAKURA_AI_ENGINE_API_KEYが設定されていません");
}

export async function suggestItemName(
  image: Buffer,
  mime: string,
  existingNames: string[],
): Promise<string> {
  const imageBase64 = image.toString("base64");
  const imageData = "data:" + mime + ";base64," + imageBase64;
  const namePrompt =
    "写真の中央に大きく写っている物の名前を、日本語で短く一つだけ答えてください。既存の名前一覧に、写真の物と特徴が一致する名前があれば、その名前をそのまま使ってください。色や形など、名前に書かれた特徴が写真と違う場合は、その名前を使わず、写真に合う名前を付けてください。説明や記号は付けず、名前だけを返してください。";
  const existingNamesText = JSON.stringify(existingNames);
  const messages = [
    { role: "system", content: namePrompt },
    {
      role: "user",
      content: [
        { type: "text", text: "既存の名前一覧: " + existingNamesText },
        { type: "image_url", image_url: { url: imageData } },
      ],
    },
  ];
  const requestBody = {
    model: "preview/Qwen3-VL-30B-A3B-Instruct",
    messages: messages,
    max_tokens: 100,
  };
  const response = await fetch(
    "https://api.ai.sakura.ad.jp/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    },
  );
  if (!response.ok) {
    throw new Error(`${response.status},Sakura AI request failed`);
  }
  const result = await response.json();
  const name = result.choices?.[0]?.message?.content;

  if (!name) {
    throw new Error("Sakura AI returned an empty name");
  }
  const trimName = name.trim();
  if (!trimName) {
    throw new Error("Sakura AI returned an empty name");
  }
  return trimName;
}
