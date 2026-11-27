import { useRef, useState } from 'react';
import { IdeaRow, Msg, Page, ScoreBadge } from './Parts.jsx';

export default function Inbox({ store, openIdea }) {
  const { state, actions } = store;
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState(null);
  const titleRef = useRef(null);
  const rows = state.ideas.filter((idea) => idea.status === 'inbox');

  const submit = (event) => {
    event.preventDefault();
    try {
      actions.addIdea(title, description);
      setTitle('');
      setDescription('');
      setError(null);
      titleRef.current.focus();
    } catch (problem) {
      setError({ field: problem.field === 'description' ? 'description' : 'title', text: problem.message });
    }
  };

  return (
    <Page name="inbox" title="Inbox" subtitle="Write it down. Score it later.">
      <form className="card stack" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="idea-title">Idea title</label>
          <input
            id="idea-title"
            ref={titleRef}
            className={`input ${error?.field === 'title' ? 'bad' : ''}`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            data-testid="idea-title-input"
          />
          <Msg text={error?.field === 'title' ? error.text : ''} testid="idea-title-error" />
        </div>
        <div className="field">
          <label htmlFor="idea-description">Description (optional)</label>
          <input
            id="idea-description"
            className={`input ${error?.field === 'description' ? 'bad' : ''}`}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            data-testid="idea-description-input"
          />
          <Msg text={error?.field === 'description' ? error.text : ''} testid="idea-description-error" />
        </div>
        <button type="submit" className="btn block" data-testid="idea-add">
          Add idea
        </button>
      </form>
      {rows.length === 0 ? (
        <div className="empty" data-testid="empty-state">
          No unscored ideas. Add one above.
        </div>
      ) : (
        <ul className="list card" data-testid="inbox-list">
          {rows.map((idea) => {
            const score = state.derived.scores[idea.id];
            return (
              <IdeaRow key={idea.id} idea={idea} badge={<ScoreBadge score={score} />} onOpen={openIdea}>
                <button type="button" className="btn sm ghost" onClick={() => openIdea(idea.id)} data-testid="act-score">
                  {score === null ? 'Score it' : 'Open'}
                </button>
              </IdeaRow>
            );
          })}
        </ul>
      )}
    </Page>
  );
}
