// Shown above the list of MCP API keys: how to connect Claude Desktop with the extension in
// public/downloads (built by `pnpm mcpb:build` from mcpb/).
export function ClaudeSetup() {
  return (
    // Same side margins as the list below it.
    <div className="gutter--left gutter--right">
      <div
        style={{
          border: '1px solid var(--theme-elevation-150)',
          borderRadius: 4,
          padding: '1rem 1.25rem',
          marginBottom: '1.5rem',
          lineHeight: 1.6,
        }}
      >
        <h3 style={{ marginTop: 0 }}>Claude koppelen aan de website</h3>
        <p style={{ marginTop: 0 }}>
          <strong>Zonder key:</strong> open in Claude (browser, telefoon of Desktop){' '}
          <strong>Instellingen &gt; Connectors &gt; Aangepaste connector toevoegen</strong>, vul het
          adres <code>https://svv04.nl/mcp</code> in en log in met je SVV&apos;04-account. Claude
          krijgt de rechten van dat account.
        </p>
        <p style={{ marginTop: 0 }}>
          <strong>Alternatief met een key:</strong> met een key kan Claude Desktop (Mac of Windows)
          nieuws en pagina&apos;s lezen en bewerken. Nieuwe nieuwsberichten worden altijd een
          concept: publiceren doe je zelf, hier in de admin.
        </p>
        <ol style={{ paddingLeft: '1.25rem', margin: '0 0 0.75rem' }}>
          <li>
            Maak hieronder een key: kies bij <strong>User</strong> voor wie Claude werkt, zet{' '}
            <strong>Enable API Key</strong> aan, kopieer de key en sla op. Claude krijgt de rechten
            van die gebruiker. Een editor leest nieuws en schrijft het als concept, een admin werkt
            ook pagina&apos;s bij.
          </li>
          <li>
            Download de extensie hieronder en open het bestand. Claude Desktop vraagt of je hem wilt
            installeren.
          </li>
          <li>
            Plak de key bij <strong>API key</strong>. Laat het site-adres staan, behalve voor een
            testomgeving.
          </li>
          <li>
            Zet de extensie aan. In een nieuw gesprek staat &quot;SVV&apos;04 website&quot; onder
            het tools-icoon. Probeer: &quot;Zet dit verslag als nieuwsbericht klaar: ...&quot;
          </li>
          <li>
            Foto&apos;s toevoegen? Vraag Claude om een uploadlink. Die opent een pagina waar je
            foto&apos;s in sleept; de link werkt een uur.
          </li>
        </ol>
        <a
          className="btn btn--style-primary btn--size-small"
          href="/downloads/svv04-claude.mcpb"
          download
          style={{ margin: 0 }}
        >
          Download extensie voor Claude Desktop
        </a>
        <p style={{ margin: '0.75rem 0 0', color: 'var(--theme-elevation-500)' }}>
          Key kwijt of iemand stopt? Verwijder de key of zet Enable API Key uit; hij werkt dan
          meteen niet meer. De extensie werkt alleen in Claude Desktop.
        </p>
      </div>
    </div>
  )
}
