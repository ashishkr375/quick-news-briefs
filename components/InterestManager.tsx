import React, { useState } from 'react';

interface InterestManagerProps {
  interests: string[];
  onInterestsChange: (interests: string[]) => void;
}

const InterestManager: React.FC<InterestManagerProps> = ({ interests, onInterestsChange }) => {
  const [currentInterest, setCurrentInterest] = useState('');

  const handleAddInterest = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentInterest && !interests.includes(currentInterest)) {
      onInterestsChange([...interests, currentInterest]);
      setCurrentInterest('');
    }
  };

  const handleRemoveInterest = (interestToRemove: string) => {
    onInterestsChange(interests.filter(i => i !== interestToRemove));
  };

  return (
    <div className="w-full max-w-md mx-auto my-4 p-5 bg-white/70 dark:bg-slate-800/70 backdrop-blur-md rounded-2xl shadow-lg border border-white/20 dark:border-slate-700/50">
      <div className="flex items-center gap-2 mb-4">
        <svg className="w-5 h-5 text-cyan-600 dark:text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
        </svg>
        <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300">Your Interests</h3>
      </div>
      <form onSubmit={handleAddInterest} className="flex gap-2 mb-4">
        <input
          type="text"
          value={currentInterest}
          onChange={(e) => setCurrentInterest(e.target.value)}
          placeholder="e.g., AI, Space Exploration"
          className="flex-grow bg-white/80 dark:bg-slate-700/80 text-gray-800 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 rounded-xl px-4 py-2.5 border border-gray-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-sm shadow-sm transition-all"
        />
        <button
          type="submit"
          className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold py-2.5 px-5 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-md hover:shadow-lg"
        >
          Add
        </button>
      </form>
      <div className="flex flex-wrap gap-2.5">
        {interests.map((interest) => (
          <div
            key={interest}
            className="flex items-center bg-gradient-to-r from-cyan-50 to-blue-50 dark:from-slate-700/80 dark:to-slate-600/80 border border-cyan-200 dark:border-slate-600 rounded-full px-4 py-2 text-sm font-medium text-gray-800 dark:text-gray-200 shadow-sm hover:shadow-md transition-all group"
          >
            <span>{interest}</span>
            <button
              onClick={() => handleRemoveInterest(interest)}
              className="ml-2 w-5 h-5 flex items-center justify-center text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-full transition-all transform group-hover:scale-110"
              aria-label={`Remove ${interest}`}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default InterestManager;