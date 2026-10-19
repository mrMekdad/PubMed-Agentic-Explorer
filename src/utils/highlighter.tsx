import React from 'react';

interface HighlightProps {
  text: string;
  query?: string;
  className?: string;
}

const COMMON_STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
  'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
  'to', 'was', 'were', 'will', 'with', 'or', 'vs'
]);

export const HighlightText: React.FC<HighlightProps> = ({ text, query = '', className = '' }) => {
  if (!text) return null;
  if (!query || !query.trim()) return <span className={className}>{text}</span>;

  const rawTokens = query
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 2 && !COMMON_STOP_WORDS.has(t));

  if (rawTokens.length === 0) {
    return <span className={className}>{text}</span>;
  }

  // Create safe regex for words
  const escaped = rawTokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return (
    <span className={className}>
      {parts.map((part, i) => {
        const isMatch = rawTokens.some(token => token.toLowerCase() === part.toLowerCase());
        if (isMatch) {
          return (
            <mark
              key={i}
              className="bg-amber-100 text-amber-950 font-medium px-0.5 rounded"
            >
              {part}
            </mark>
          );
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </span>
  );
};
