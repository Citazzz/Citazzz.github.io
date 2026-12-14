import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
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
  const field = useRef(null);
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

  function clearSearch() {
    setQuery('');
    field.current?.focus();
  }

  return <>
    <section className="ui search-tools" role="search" aria-label="Writing" lang="en">
      <div className="search-field">
        <Search size={21} strokeWidth={1.6} aria-hidden="true" />
        <input ref={field} type="search" aria-label="Search titles and summaries"
          placeholder="Search titles and summaries"
          value={query} onChange={e => setQuery(e.target.value)} />
        {query && <button aria-label="Clear search" onClick={clearSearch}>
          <X size={18} aria-hidden="true" />
        </button>}
      </div>
      <div className="filters" role="group" aria-label="Topics">
        <span className="filter-name">Topics</span>
        {choices.map(tag => <label key={tag}>
          <input type="checkbox" checked={tags.includes(tag)}
            onChange={e => update({tags: e.target.checked ? [...tags, tag] : tags.filter(t => t !== tag)})} />
          {tag}
        </label>)}
        {tags.length > 0 && <button className="clear" onClick={() => update({tags: []})}>Clear topics</button>}
      </div>
      <div className="filters" role="group" aria-label="Date range">
        <span className="filter-name">Date range</span>
        <DateInput label="From" value={start} onChange={start => update({start})} />
        <DateInput label="To" value={end} onChange={end => update({end})} />
        {(start || end) && <button className="clear" onClick={() => update({start: '', end: ''})}>Clear dates</button>}
      </div>
    </section>
    <div className="result-head ui" lang="en">
      <p role="status">{results.length} of {posts.length} {posts.length === 1 ? 'article' : 'articles'}</p>
      {(query || tags.length > 0 || start || end) && <button className="clear" onClick={() => {
        update({ tags: [], start: '', end: '' });
        clearSearch();
      }}>Reset all</button>}
    </div>
    {results.map(({post}) => <article key={post.slug} className="result">
      <time dateTime={post.date}>{post.date}</time>
      <div>
        <h2><a href={'/blog/' + post.slug}><Highlight text={post.title} words={words} /></a></h2>
        <p><Highlight text={post.description} words={words} /></p>
        <div className="topics">{post.tags.map(tag => <a key={tag} href={'/blog?tags=' + encodeURIComponent(tag)}>{tag}</a>)}</div>
      </div>
    </article>)}
    {!results.length && <p className="no-matches" lang="en">{start && end && start > end ? 'Choose an end date on or after the start date.' : 'No matches. Try another search or clear the filters.'}</p>}
  </>;
}
