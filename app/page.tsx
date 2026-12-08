import { HomeView } from "@/components/views/HomeView";

// Defaults from content/site.ts plus edits saved in /admin (Content, Visibility); both cached.
export default function Home() {
  return <HomeView preview={false} />;
}
