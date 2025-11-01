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
    <div className="w-full max-w-md mx-auto my-4 p-4 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm rounded-lg">
      <form onSubmit={handleAddInterest} className="flex gap-2 mb-3">
        <input
          type="text"
          value={currentInterest}
          onChange={(e) => setCurrentInterest(e.target.value)}
          placeholder="e.g., AI, Space Exploration"
          className="flex-grow bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 rounded-md px-3 py-2 border border-gray-300 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500"
        />
        <button
          type="submit"
          className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-2 px-4 rounded-md transition-colors"
        >
          Add
        </button>
      </form>
      <div className="flex flex-wrap gap-2">
        {interests.map((interest) => (
          <div
            key={interest}
            className="flex items-center bg-gray-200 dark:bg-slate-700 rounded-full px-3 py-1 text-sm text-gray-800 dark:text-gray-200"
          >
            <span>{interest}</span>
            <button
              onClick={() => handleRemoveInterest(interest)}
              className="ml-2 text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white"
              aria-label={`Remove ${interest}`}
            >
              &times;
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default InterestManager;