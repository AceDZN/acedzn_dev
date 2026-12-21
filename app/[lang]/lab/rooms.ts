export const rooms = ["archive", "resume", "notes", "contact"] as const;
export type Room = typeof rooms[number];
export const hebrewTitles = ["הנדסת הקשר", "ארכיטקטורת MCP מבוזרת", "תהליכים מרובי סוכנים", "קינמטיקה הפוכה ב־R3F"];
export const titles = ["Context engineering", "Federated MCP architectures", "Multi-agent pipelines", "Procedural IK in R3F"];
export type RoomState = {
  room?: Room;
  selection: number;
  email: string;
  onAction: (index: number) => void;
};
