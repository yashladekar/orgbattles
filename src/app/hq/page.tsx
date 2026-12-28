import Link from "next/link";
import { GuildGame } from "./GuildGame";
import "./guild.css";
export default function Page() {
  return <GuildGame office={<Link href="/">← Office</Link>} />;
}
