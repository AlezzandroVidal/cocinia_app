import type { ChatMessage } from "@/lib/agent/chat-state";

import { assistantPose } from "./assistant-avatar";

const base: ChatMessage = {
  id: "1",
  role: "assistant",
  text: "",
  attachments: [],
  tools: [],
  dishes: [],
  cart: [],
  charts: [],
  actions: [],
};
const dish = { id: "d", name: "Suspiro", price: 18, image_url: null, allergens: [] };

describe("assistantPose", () => {
  it("piensa mientras responde y se entristece con un error", () => {
    expect(assistantPose(base, true)).toBe("thinking");
    expect(assistantPose({ ...base, error: "sin conexión" }, false)).toBe("stressed");
  });

  it("actúa lo que hizo: anotar, servir o trabajar en el sistema", () => {
    const cart = [{ change: "added" as const, name: "Chicha", quantity: 1 }];
    expect(assistantPose({ ...base, text: "Listo", cart }, false)).toBe("checklist");
    expect(assistantPose({ ...base, text: "Mira", dishes: [dish] }, false)).toBe("serving");
    const action = {
      title: "t",
      description: "d",
      method: "POST" as const,
      path: "/x",
      body: null,
    };
    expect(assistantPose({ ...base, text: "Ok", actions: [action] }, false)).toBe("laptop");
    expect(assistantPose({ ...base, text: "Hola" }, false)).toBe("cheer");
  });
});
