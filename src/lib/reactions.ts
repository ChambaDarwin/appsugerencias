import type { ReactionType } from "../types";

// Solo iconos, en el orden en que se muestran
export const REACTIONS: { type: ReactionType; icon: string; color: string }[] = [
  { type: "like", icon: "👍", color: "#1877f2" },
  { type: "love", icon: "❤️", color: "#f33e58" },
  { type: "wow", icon: "😮", color: "#f7b125" },
  { type: "idea", icon: "💡", color: "#f5a623" },
];

export const REACTION_ICON: Record<ReactionType, string> = {
  like: "👍",
  love: "❤️",
  wow: "😮",
  idea: "💡",
};

export const REACTION_COLOR: Record<ReactionType, string> = {
  like: "#1877f2",
  love: "#f33e58",
  wow: "#f7b125",
  idea: "#f5a623",
};
