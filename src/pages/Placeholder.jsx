// Generic "coming in a later phase" page for modules not yet implemented.
// Keeps navigation honest while the foundation is verified.
export default function Placeholder({ title, phase, description }) {
  return (
    <div>
      <div style={{ marginBottom: 18 }}>
        <h1 style={{ fontSize: 22 }}>{title}</h1>
        {description && (
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>{description}</p>
        )}
      </div>
      <div
        className="card"
        style={{
          padding: 40,
          textAlign: 'center',
          color: 'var(--text-muted)',
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--navy)', marginBottom: 6 }}>
          {title} module
        </div>
        <div style={{ fontSize: 13 }}>
          Scheduled for {phase}. The screen scaffolding and route are ready; functionality
          is built in that phase.
        </div>
      </div>
    </div>
  );
}
