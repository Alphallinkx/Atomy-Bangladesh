import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "react-email";

import { type Lead } from "@/features/registration/lead";
import {
  emailGroups,
  previewLead,
  whatsappUrl,
} from "@/lib/server/email-content";

export default function AdminRegistration({
  lead = previewLead,
}: {
  lead?: Lead;
}) {
  return (
    <Html lang="en">
      <Head />
      <Preview>New pre-launch registration from {lead.values.name}</Preview>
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
            maxWidth: 590,
          }}
        >
          <Section
            style={{
              backgroundColor: "#0b4ea2",
              color: "#ffffff",
              padding: "20px 24px",
            }}
          >
            <Text style={{ margin: 0, fontSize: 13 }}>Atomy Bangladesh</Text>
            <Heading as="h1" style={{ margin: "8px 0 0", fontSize: 24 }}>
              New pre-launch registration
            </Heading>
          </Section>
          <Section style={{ padding: "10px 24px 24px" }}>
            {emailGroups(lead).map((group) => (
              <table
                key={group.title}
                style={{
                  borderCollapse: "collapse",
                  tableLayout: "fixed",
                  width: "100%",
                  fontSize: 14,
                }}
              >
                <caption
                  style={{
                    color: "#0b4ea2",
                    marginTop: 15,
                    textAlign: "left",
                    fontSize: 17,
                    fontWeight: "bold",
                  }}
                >
                  {group.title}
                </caption>
                <tbody>
                  {group.rows.map(({ label, value, href }) => (
                    <tr key={label}>
                      <th
                        scope="row"
                        style={{
                          padding: "7px 8px 7px 0",
                          borderBottom: "1px solid #e6eff8",
                          textAlign: "left",
                          verticalAlign: "top",
                          width: "39%",
                        }}
                      >
                        {label}
                      </th>
                      <td
                        style={{
                          padding: "7px 0",
                          borderBottom: "1px solid #e6eff8",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {href ? (
                          <Link href={href} style={{ color: "#0b4ea2" }}>
                            {value}
                          </Link>
                        ) : (
                          value || "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
            <Button
              href={whatsappUrl(lead)}
              style={{
                marginTop: 24,
                backgroundColor: "#0b4ea2",
                color: "#fff",
                borderRadius: 8,
                padding: "12px 17px",
                fontWeight: "bold",
              }}
            >
              Open WhatsApp chat
            </Button>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
