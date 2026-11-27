import { IdeaRow, Page, ScoreBadge, StatusButtons } from './Parts.jsx';
import { STATUS_LABEL } from './format.js';

export default function Ideas({ store, openIdea, makeMain, run, openCompare }) {
  const { state, actions } = store;
  const { derived, ideas } = state;
  const closed = (idea) => idea.status === 'done' || idea.status === 'dropped';
  const ranked = derived.ranked.filter((idea) => !closed(idea));
  const unscored = ideas.filter((idea) => !closed(idea) && derived.scores[idea.id] === null);
  const finished = [
    ...derived.ranked.filter(closed),
    ...ideas.filter((idea) => closed(idea) && derived.scores[idea.id] === null),
  ];
  const rec = derived.recommended;
  const quietOf = (idea) => derived.stalled.find((item) => item.id === idea.id);
  const onStatus = (id, status) => run(() => actions.setStatus(id, status));

  const scoredRow = (idea) => (
    <IdeaRow
      key={idea.id}
      idea={idea}
      badge={<ScoreBadge score={derived.scores[idea.id]} />}
      quiet={quietOf(idea)}
      onOpen={openIdea}
    >
      <StatusButtons idea={idea} mode="row" onMakeMain={makeMain} onStatus={onStatus} onOpen={openIdea} />
    </IdeaRow>
  );

  return (
    <Page
      name="ideas"
      title="Ideas"
      subtitle="Best score first."
      aside={
        <button
          type="button"
          className="btn ghost"
          disabled={ideas.length < 2}
          aria-describedby={ideas.length < 2 ? 'compare-hint' : undefined}
          onClick={openCompare}
          data-testid="compare-open"
        >
          Compare ideas
        </button>
      }
    >
      {ideas.length < 2 && (
        <p className="mute" id="compare-hint" data-testid="compare-hint">
          Add a second idea to compare.
        </p>
      )}
      {rec && (
        <div className="rec" data-testid="recommended">
          <p className="kicker">Recommended main idea</p>
          <p className="big" data-testid="recommended-title">
            {rec.title}
          </p>
          <p className="mute" data-testid="recommended-note">
            {rec.status === 'main'
              ? 'This idea is already your main idea.'
              : `Score ${derived.scores[rec.id]} of 100`}
          </p>
        </div>
      )}
      {ranked.length === 0 && (
        <div className="empty" data-testid="empty-state">
          No scored ideas yet. Score an idea from the Inbox.
        </div>
      )}
      {(ranked.length > 0 || unscored.length > 0) && (
        <ul className="list card" data-testid="ranked-list">
          {ranked.map(scoredRow)}
          {unscored.map((idea) => (
            <IdeaRow key={idea.id} idea={idea} badge={<ScoreBadge score={null} />} onOpen={openIdea}>
              {idea.status === 'main' || idea.status === 'test' ? (
                <StatusButtons idea={idea} mode="row" onMakeMain={makeMain} onStatus={onStatus} onOpen={openIdea} />
              ) : (
                <button type="button" className="btn sm ghost" onClick={() => openIdea(idea.id)} data-testid="act-score">
                  Score it
                </button>
              )}
            </IdeaRow>
          ))}
        </ul>
      )}
      {finished.length > 0 && (
        <>
          <p className="kicker" style={{ marginTop: 24 }}>
            Done and dropped
          </p>
          <ul className="list card" data-testid="closed-list">
            {finished.map((idea) => (
              <IdeaRow
                key={idea.id}
                idea={idea}
                badge={<ScoreBadge score={null} word={STATUS_LABEL[idea.status]} />}
                onOpen={openIdea}
              >
                <StatusButtons idea={idea} mode="row" onMakeMain={makeMain} onStatus={onStatus} onOpen={openIdea} />
              </IdeaRow>
            ))}
          </ul>
        </>
      )}
    </Page>
  );
}
