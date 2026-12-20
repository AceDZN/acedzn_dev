export const rooms = ["archive", "resume", "notes", "contact"] as const;
export type Room = typeof rooms[number];
export const titles = ["Context engineering", "Federated MCP architectures", "Multi-agent pipelines", "Procedural IK in R3F"];
export type RoomState = {
  room?: Room;
  selection: number;
  email: string;
  onAction: (index: number) => void;
};
