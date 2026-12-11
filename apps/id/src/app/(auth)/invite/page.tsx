import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@lc/ui/components/skeleton";
import { getCurrentUser } from "@lc/core/lib/auth/session";
import { readInviteToken } from "@/lib/invite-cookie";
import { InviteCapture } from "./invite-capture";
import { AcceptInvite, InviteNeedsAccount, InviteMissing } from "./invite-states";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Invite");
  return { title: t("title") };
}

/**
 * Invitation links look like /invite#<token>. The token is read in the browser, kept in an
 * httpOnly cookie while the person signs in or signs up, and accepted once they are signed in.
 */
export default function InvitePage() {
  return (
    <div className="mx-auto w-full max-w-md">
      <InviteCapture>
        <Suspense fallback={<Skeleton className="h-48" />}>
          <InviteStatus />
        </Suspense>
      </InviteCapture>
    </div>
  );
}

async function InviteStatus() {
  const [token, user] = await Promise.all([readInviteToken(), getCurrentUser()]);
  if (!token) return <InviteMissing />;
  if (!user) return <InviteNeedsAccount />;
  return <AcceptInvite email={user.email} />;
}
