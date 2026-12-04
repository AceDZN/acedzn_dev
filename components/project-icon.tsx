import {
  Book,
  Mic,
  Code,
  Layout,
  Bot,
  Headphones,
  Scissors,
  Keyboard,
  Gamepad2,
  Calculator,
  Globe,
  FlaskConical,
  Languages,
} from "lucide-react";
import type { Project } from "@/lib/projects";

const icons = {
  book: Book,
  mic: Mic,
  code: Code,
  layout: Layout,
  bot: Bot,
  headphones: Headphones,
  scissors: Scissors,
  keyboard: Keyboard,
  games: Gamepad2,
  math: Calculator,
  globe: Globe,
  science: FlaskConical,
  languages: Languages,
};

export function ProjectIcon({
  icon,
  className,
}: {
  icon: Project["icon"];
  className?: string;
}) {
  const Icon = icons[icon];
  return <Icon className={className} aria-hidden="true" strokeWidth={1.5} />;
}
