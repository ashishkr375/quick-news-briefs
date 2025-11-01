import React from 'react';
import { NewsArticle } from '../types';

interface NewsCardProps {
  article: NewsArticle;
  position: 'active' | 'next' | 'previous' | 'gone';
  dragX: number;
  isDragging: boolean;
}

const CardPositionStyles = {
    active: 'opacity-100 transform translate-y-0 scale-100 z-20',
    next: 'opacity-100 transform translate-y-4 scale-95 z-10',
    previous: 'opacity-0 transform -translate-x-full rotate-[-10deg] z-0',
    gone: 'opacity-0 transform translate-x-full rotate-[10deg] z-0',
};

const formatDate = (dateString: string) => {
  if (!dateString) return '';
  try {
    // Add time to prevent timezone issues from changing the date
    const date = new Date(`${dateString}T12:00:00Z`);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    });
  } catch (e) {
    return dateString;
  }
};

const ShareIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
    </svg>
);

const NewsCard: React.FC<NewsCardProps> = ({ article, position, dragX, isDragging }) => {
  const isActive = position === 'active';

  const dynamicStyle: React.CSSProperties = isActive ? {
    transform: `translateX(${dragX}px) rotate(${dragX / 20}deg)`,
    transition: isDragging ? 'none' : 'transform 0.3s ease-out',
  } : {};

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card drag when clicking share
    if (navigator.share) {
      try {
        await navigator.share({
          title: article.title,
          text: article.summary,
          url: article.sources?.[0]?.uri || window.location.href,
        });
      } catch (error) {
        console.error('Error sharing:', error);
      }
    } else {
      alert('Sharing is not supported on this browser.');
    }
  };

  return (
    <div
      style={dynamicStyle}
      className={`absolute top-0 left-0 w-full h-full p-6 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl transition-all duration-500 ease-in-out flex flex-col ${CardPositionStyles[position]} ${!isActive ? 'pointer-events-none' : ''}`}
    >
      <h2 className="text-xl md:text-2xl font-bold mb-2 text-cyan-600 dark:text-cyan-400 flex-shrink-0">{article.title}</h2>
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 flex-shrink-0">{formatDate(article.publishedDate)}</p>
      
      <div className="flex-grow overflow-y-auto pr-2 h-auto">
        <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{article.summary}</p>
      </div>
      
      {article.sources && article.sources.length > 0 && (
        <div className="mt-4 flex-shrink-0 border-t border-gray-200 dark:border-gray-700 pt-3">
          <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-2">Sources:</h3>
          <div className="flex flex-col gap-0 max-h-20 overflow-y-auto">
            {article.sources.map((source, index) => (
              <a
                key={index}
                href={source.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-cyan-600 dark:text-cyan-500 hover:underline truncate"
              >
                {source.title}
              </a>
            ))}
          </div>
        </div>
      )}

      {navigator.share && (
          <button 
            onClick={handleShare} 
            className="absolute bottom-4 right-4 bg-gray-200 dark:bg-slate-700 p-2 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-slate-600 transition-colors"
            aria-label="Share article"
            title="Share article"
           >
              <ShareIcon />
          </button>
      )}
    </div>
  );
};

export default NewsCard;