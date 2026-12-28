/** A chat message as the browser receives it. */
export type ChatMessage = {
  _id: string;
  user: string;
  content: string;
  createdAt: string;
  author: { username?: string; name?: string };
};

export type LiveUpdate = {
  online: number;
  messages: ChatMessage[];
};
