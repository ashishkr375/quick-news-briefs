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
    next: 'opacity-80 transform translate-y-6 scale-[0.96] z-10',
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
      className={`absolute top-0 left-0 w-full h-full p-6 bg-gradient-to-br from-white to-gray-50 dark:from-slate-800 dark:to-slate-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-slate-700 transition-all duration-500 ease-in-out flex flex-col ${CardPositionStyles[position]} ${!isActive ? 'pointer-events-none' : ''}`}
    >

      
      <h2 className="text-xl md:text-2xl font-bold mb-2 mt-2 bg-gradient-to-r from-cyan-600 to-blue-600 dark:from-cyan-400 dark:to-blue-400 bg-clip-text text-transparent flex-shrink-0 leading-tight">{article.title}</h2>
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 flex-shrink-0 font-medium flex items-center gap-1">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        {formatDate(article.publishedDate)}
      </p>
      
      <div className="flex-grow overflow-y-auto pr-2 h-auto custom-scrollbar">
        <p className="text-gray-700 dark:text-gray-300 leading-relaxed text-[15px]">{article.summary}</p>
      </div>
      
      {article.sources && article.sources.length > 0 && (
        <div className="mt-4 flex-shrink-0 border-t border-gray-200 dark:border-gray-700 pt-4 bg-gray-50/50 dark:bg-slate-900/50 -mx-6 px-6 pb-2 rounded-b-3xl">
          <h3 className="text-sm font-bold text-gray-600 dark:text-gray-400 mb-2.5 flex items-center gap-1.5">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
            Sources
          </h3>
          <div className="flex flex-col gap-0.5 overflow-y-auto max-h-20 custom-scrollbar">
            {article.sources.map((source, index) => (
              <a
                key={index}
                href={source.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-cyan-600 dark:text-cyan-400 hover:text-blue-600 dark:hover:text-blue-400 hover:underline truncate transition-colors flex items-center gap-1 group"
              >
                <span className="w-1 h-1 rounded-full bg-cyan-500 group-hover:bg-blue-500 transition-colors"></span>
                {source.title}
              </a>
            ))}
          </div>
        </div>
      )}

      {navigator.share && (
          <button 
            onClick={handleShare} 
            className="absolute bottom-4 right-4 bg-gradient-to-br from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 p-3 rounded-full text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-110 group"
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