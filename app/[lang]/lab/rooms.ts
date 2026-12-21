export const rooms = ["archive", "resume", "notes", "contact"] as const;
export const views = ["about", "projects", ...rooms] as const;
export type Room = typeof rooms[number];
export type RoomState = {
  room?: Room;
  selection: number;
  email: string;
  onAction: (index: number) => void;
};
