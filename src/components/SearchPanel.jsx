import { useEffect, useState } from 'react';
import DateInput from './ui/DateInput.jsx';

function Highlight({ text, words }) {
  if (!words.length) return text;
  const escaped = words.map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return text.split(new RegExp('(' + escaped.join('|') + ')', 'gi'))
    .map((part, i) => i % 2 ? <mark key={i}>{part}</mark> : part);
}

function rank(post, query, words) {
  if (!words.length) return 1;
  const title = post.title.toLowerCase();
  const description = post.description.toLowerCase();
  let score = title.includes(query) ? 100 : 0;
  for (const word of words) {
    if (title.includes(word)) score += 10;
    if (description.includes(word)) score += 1;
  }
  return score;
}

export default function SearchPanel({ posts }) {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ tags: [], start: '', end: '' });
  useEffect(() => {
    function readFilters() {
      const params = new URLSearchParams(window.location.search);
      setFilters({
        tags: (params.get('tags') || '').split(',').filter(Boolean),
        start: params.get('start') || '',
        end: params.get('end') || '',
      });
    }
    readFilters();
    window.addEventListener('popstate', readFilters);
    return () => window.removeEventListener('popstate', readFilters);
  }, []);

  function update(changes) {
    const next = { ...filters, ...changes };
    const url = new URL(window.location.href);
    for (const key of ['tags', 'start', 'end']) {
      const value = String(next[key]);
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.pushState(null, '', url);
    setFilters(next);
  }

  const { tags, start, end } = filters;
  const choices = [...new Set(posts.flatMap(post => post.tags))].sort();
  const search = query.toLowerCase().trim();
  const words = search.split(/\s+/).filter(Boolean);
  const results = posts
    .filter(post => tags.every(tag => post.tags.includes(tag)) &&
      (!start || post.date >= start) && (!end || post.date <= end))
    .map(post => ({ post, score: rank(post, search, words) }))
    .filter(result => result.score > 0)
    .sort((a,b) => b.score - a.score);

  return <>
    <input type="search" aria-label="Search writing" placeholder="Search writing"
      value={query} onChange={e => setQuery(e.target.value)} />
    <div className="filters ui">
      <span className="label">Topics</span>
      {choices.map(tag => <button key={tag} aria-pressed={tags.includes(tag)}
        onClick={() => update({tags: tags.includes(tag) ? tags.filter(t => t !== tag) : [...tags, tag]})}>
        {tag}
      </button>)}
      {tags.length > 0 && <button onClick={() => update({tags: []})}>Clear topics</button>}
    </div>
    <div className="filters ui">
      <DateInput label="From" value={start} onChange={start => update({start})} />
      <DateInput label="To" value={end} onChange={end => update({end})} />
      {(start || end) && <button onClick={() => update({start: '', end: ''})}>Clear dates</button>}
    </div>
    <p className="label count" role="status">{results.length} {results.length === 1 ? 'entry' : 'entries'}</p>
    {results.map(({post}) => <article key={post.slug} className="result">
      <time dateTime={post.date}>{post.date}</time>
      <div>
        <h2><a href={'/blog/' + post.slug}><Highlight text={post.title} words={words} /></a></h2>
        <p><Highlight text={post.description} words={words} /></p>
        <div className="topics">{post.tags.map(tag => <a key={tag} href={'/blog?tags=' + encodeURIComponent(tag)}>{tag}</a>)}</div>
      </div>
    </article>)}
    {!results.length && <p>{start && end && start > end ? 'Choose an end date on or after the start date.' : 'No matches. Try another search or clear the filters.'}</p>}
  </>;
}
