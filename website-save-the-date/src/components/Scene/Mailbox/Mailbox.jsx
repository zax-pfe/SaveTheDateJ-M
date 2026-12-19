import Sprite from "@/components/Sprite/Sprite";
import MailboxHalo from "@/components/Scene/MailboxHalo/MailboxHalo";

// The mailbox, in the foreground on the right, with a golden halo inviting to tap it.
export default function Mailbox() {
  return (
    <Sprite id="mailbox" url="/assets/IMG/mailbox.webp" height={0.68} castShadow>
      <MailboxHalo />
    </Sprite>
  );
}
