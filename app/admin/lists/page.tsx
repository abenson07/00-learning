import Link from "next/link";

import { Card, Page } from "@/components/admin/ui";
import { LISTS } from "@/lib/admin/lists";

export default function Lists() {
  return (
    <Page title="Lists">
      <Card>
        <ul className="space-y-2">
          {Object.entries(LISTS).map(([name, list]) => <li key={name}><Link href={`/admin/lists/${name}`} className="underline">{list.title}</Link></li>)}
        </ul>
      </Card>
    </Page>
  );
}
