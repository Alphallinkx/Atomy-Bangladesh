import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from "react-email";

import bn from "@/content/messages/bn.json";
import en from "@/content/messages/en.json";
import type { Locale } from "@/i18n/routing";
import { previewLead } from "@/lib/server/email-content";

export function confirmationCopy(locale: Locale) {
  return locale === "bn" ? bn.email : en.email;
}

export function confirmationText(
  name: string,
  locale: Locale,
  copy = confirmationCopy(locale),
) {
  return [
    `${copy.hello}, ${name}!`,
    "",
    copy.body,
    "",
    copy.footer,
    "",
    copy.unsubscribe,
  ].join("\n");
}

export default function LeadConfirmation({
  name = previewLead.values.name,
  locale = "bn",
  copy = confirmationCopy(locale),
}: {
  name?: string;
  locale?: Locale;
  copy?: ReturnType<typeof confirmationCopy>;
}) {
  return (
    <Html lang={locale}>
      <Head />
      <Preview>{copy.subject}</Preview>
      <Body
        style={{
          backgroundColor: "#eaf4fc",
          fontFamily: "Arial, sans-serif",
          color: "#0b274a",
          padding: "24px 8px",
        }}
      >
        <Container
          style={{
            backgroundColor: "#fff",
            borderRadius: 12,
            overflow: "hidden",
            width: "100%",
            maxWidth: 560,
          }}
        >
          <Section
            style={{
              backgroundColor: "#0b4ea2",
              color: "#ffffff",
              padding: "20px 24px",
            }}
          >
            <Text style={{ margin: 0, fontSize: 13 }}>
              {locale === "bn" ? "অ্যাটমি বাংলাদেশ" : "Atomy Bangladesh"}
            </Text>
            <Heading as="h1" style={{ margin: "8px 0 0", fontSize: 24 }}>
              {copy.heading}
            </Heading>
          </Section>
          <Section style={{ padding: "10px 24px 24px", lineHeight: 1.65 }}>
            <Text style={{ fontSize: 16 }}>
              {copy.hello}, {name}!
            </Text>
            <Text style={{ fontSize: 16 }}>{copy.body}</Text>
            <Text style={{ color: "#0b4ea2", fontWeight: "bold" }}>
              {copy.footer}
            </Text>
            <Text style={{ color: "#48627c", fontSize: 13 }}>
              {copy.unsubscribe}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
