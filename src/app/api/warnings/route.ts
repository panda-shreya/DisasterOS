import { NextRequest, NextResponse } from "next/server";

const TRANSLATIONS: Record<string, Record<string, string>> = {
  English: {
    prefix: "EMERGENCY ALERT",
    action: "Avoid flooded corridors and proceed to the nearest verified shelter.",
  },
  Hindi: {
    prefix: "आपातकालीन चेतावनी",
    action: "जलभराव वाले मार्गों से बचें और निकटतम सुरक्षित आश्रय केंद्र पर जाएं।",
  },
  Kannada: {
    prefix: "ತುರ್ತು ಎಚ್ಚರಿಕೆ",
    action: "ಪ್ರವಾಹ ಪೀಡಿತ ರಸ್ತೆಗಳನ್ನು ತಪ್ಪಿಸಿ ಮತ್ತು ಹತ್ತಿರದ ಸುರಕ್ಷಿತ ಆಶ್ರಯ ಕೇಂದ್ರಕ್ಕೆ ತೆರಳಿ.",
  },
  Tamil: {
    prefix: "அவசர எச்சரிக்கை",
    action: "வெள்ளம் சூழ்ந்த சாலைகளைத் தவிர்த்து அருகிலுள்ள பாதுகாப்பு முகாமிற்குச் செல்லவும்.",
  },
  Telugu: {
    prefix: "అత్యవసర హెచ్చరిక",
    action: "వరద ప్రభావిత రహదారులను నివారించి సమీప సురక్షిత ఆశ్రయానికి వెళ్ళండి.",
  },
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const headline = String(body.headline || "Severe Hazard Warning");
    const sector = String(body.sector || "Sector 4B");
    const radiusKm = Number(body.radiusKm || 2.5);
    const severity = String(body.severity || "Extreme");
    const language = String(body.language || "English");

    const t = TRANSLATIONS[language] || TRANSLATIONS.English;
    const translatedMessage = `${t.prefix} (${sector}, ${radiusKm} km radius): ${headline}. ${t.action}`;
    const capId = `CAP-IN-KA-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const sentAt = new Date().toISOString();

    const capXml = `<?xml version="1.0" encoding="UTF-8"?>
<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2">
  <identifier>${capId}</identifier>
  <sender>command@disasteros.gov.in</sender>
  <sent>${sentAt}</sent>
  <status>Actual</status>
  <msgType>Alert</msgType>
  <scope>Public</scope>
  <info>
    <language>${language}</language>
    <category>Geo</category>
    <event>${headline}</event>
    <urgency>Immediate</urgency>
    <severity>${severity}</severity>
    <certainty>Observed</certainty>
    <headline>${headline}</headline>
    <description>${translatedMessage}</description>
    <area>
      <areaDesc>${sector} (${radiusKm} km geo-fence)</areaDesc>
    </area>
  </info>
</alert>`;

    return NextResponse.json({
      capId,
      translatedMessage,
      capXml,
      sentAt,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate CAP warning" },
      { status: 400 }
    );
  }
}
