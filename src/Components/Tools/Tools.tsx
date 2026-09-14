import '@/Components/Tools/Tools.css';

type ToolsType = {
  isHidden: boolean;
  sectionTitle: string;
  entries: (string | {
    category: string;
    skills: string[];
  })[];
};

export type ToolsProp = {
  toolsData: ToolsType;
};

function Tools({ toolsData }: ToolsProp) {
  // Guard to avoid rendering unnecessary markup.
  if (toolsData.isHidden) return null;

  return (
    <section className="tools__section" id="tools">
      <h2 className="interests__heading section-title">
        {toolsData.sectionTitle}
      </h2>
      {/* <div className="tools__entries">{toolsData.entries.join(', ')}</div> */}
      <ul className="tools__entries">
        {toolsData.entries.map((entry, index) => (
          <li key={`tool-${index}`} className="tools__entry">
            {typeof entry === 'string' ? (
              entry
            ) : (
              <>
                <strong className="tools__category">
                  {entry.category}:
                </strong>{' '}
                {entry.skills.join(' · ')}
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default Tools;
