import React, { useState, useEffect, useCallback, useRef } from 'react';
import { NewsArticle, NewsCategory } from './types';
import { fetchNews, getCountryFromCoords } from './services/geminiService';
import NewsCard from './components/NewsCard';
import InterestManager from './components/InterestManager';

const LoadingIcon = () => (
    <svg className="animate-spin h-10 w-10 text-cyan-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

const SunIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707" />
    </svg>
);

const MoonIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
    </svg>
);

const SpeakerOnIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
    </svg>
);

const SpeakerOffIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" clipRule="evenodd" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 14l-2-2m0 0l-2-2m2 2l-2 2m2-2l2-2" />
    </svg>
);


const App: React.FC = () => {
    const [news, setNews] = useState<NewsArticle[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [category, setCategory] = useState<NewsCategory>(NewsCategory.INTERNATIONAL);
    const [interests, setInterests] = useState<string[]>(() => {
        try {
            const savedInterests = localStorage.getItem('newsInterests');
            return savedInterests ? JSON.parse(savedInterests) : ['AI', 'Space Exploration'];
        } catch {
            return ['AI', 'Space Exploration'];
        }
    });
    const [theme, setTheme] = useState<'light' | 'dark'>(() => {
        const savedTheme = localStorage.getItem('newsTheme') as 'light' | 'dark';
        return savedTheme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    });
    const [country, setCountry] = useState<string | undefined>(undefined);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [locationStatus, setLocationStatus] = useState('Requesting location permission...');
    const [dragX, setDragX] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [isReadingAloud, setIsReadingAloud] = useState(false);
    
    // Speech synthesis state
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
    const [selectedVoiceURI, setSelectedVoiceURI] = useState<string | null>(() => localStorage.getItem('newsVoiceURI'));
    const [speechRate, setSpeechRate] = useState<number>(() => {
        const savedRate = localStorage.getItem('newsSpeechRate');
        return savedRate ? parseFloat(savedRate) : 1;
    });

    const isReadingAloudRef = useRef(isReadingAloud);
    const dragStartRef = useRef<{ x: number } | null>(null);
    const SWIPE_THRESHOLD = 100; // pixels

    useEffect(() => {
        isReadingAloudRef.current = isReadingAloud;
    }, [isReadingAloud]);

    useEffect(() => {
        localStorage.setItem('newsInterests', JSON.stringify(interests));
    }, [interests]);
    
    useEffect(() => {
        localStorage.setItem('newsSpeechRate', String(speechRate));
    }, [speechRate]);
    
    useEffect(() => {
        if(selectedVoiceURI) {
            localStorage.setItem('newsVoiceURI', selectedVoiceURI);
        }
    }, [selectedVoiceURI]);

    useEffect(() => {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem('newsTheme', theme);
    }, [theme]);
    
    useEffect(() => {
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                setLocationStatus('Determining country...');
                const fetchedCountry = await getCountryFromCoords(position.coords.latitude, position.coords.longitude);
                setCountry(fetchedCountry);
                setLocationStatus(`News for ${fetchedCountry}`);
            },
            () => {
                setLocationStatus('Location unavailable. Enable permissions to see local news.');
                setCountry(null); 
            },
            { timeout: 10000 }
        );
    }, []);

    // Effect to populate voices
    useEffect(() => {
        const synth = window.speechSynthesis;
        const updateVoices = () => {
            const availableVoices = synth.getVoices();
            setVoices(availableVoices);
            // If no voice is selected or the selected one isn't available, pick a default
            if (!selectedVoiceURI && availableVoices.length > 0) {
                 const defaultVoice = availableVoices.find(v => v.lang.startsWith('en')) || availableVoices[0];
                 if(defaultVoice) setSelectedVoiceURI(defaultVoice.voiceURI);
            }
        };
        // Voices may load asynchronously
        synth.onvoiceschanged = updateVoices;
        updateVoices();
    }, [selectedVoiceURI]);

    const generatePrompt = useCallback(() => {
        const basePrompt = `Generate the top 5 recent news stories. Provide a brief, one-paragraph summary for each.
Respond with ONLY a single, valid JSON array inside a \`\`\`json markdown block.
Each object in the array must have these keys: "title", "summary", and "publishedDate" (in "YYYY-MM-DD" format).`;
        
        switch (category) {
            case NewsCategory.MY_COUNTRY:
                return country 
                    ? `For the country "${country}", ${basePrompt}` 
                    : `For an average user's country (assume USA if unknown), ${basePrompt}`;
            case NewsCategory.MY_INTERESTS:
                return `On the topics of "${interests.join(', ')}", ${basePrompt}`;
            case NewsCategory.INTERNATIONAL:
            default:
                return `On international and world events, ${basePrompt}`;
        }
    }, [category, country, interests]);

    const loadNews = useCallback(async () => {
        if (category === NewsCategory.MY_COUNTRY && country === undefined) {
            return;
        }
        setIsLoading(true);
        setError(null);
        setNews([]);
        try {
            const prompt = generatePrompt();
            const fetchedNews = await fetchNews(prompt);
            setNews(fetchedNews);
            setCurrentIndex(0);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
            setNews([]);
        } finally {
            setIsLoading(false);
        }
    }, [generatePrompt, category, country]);

    useEffect(() => {
        loadNews();
    }, [loadNews]);

    const handleSwipe = useCallback(() => {
        if (currentIndex < news.length - 1) {
            setCurrentIndex(prev => prev + 1);
        } else {
           loadNews();
        }
    }, [currentIndex, news.length, loadNews]);
    
    // Main effect for text-to-speech
    useEffect(() => {
        const synth = window.speechSynthesis;
        if (!('speechSynthesis' in window)) return;

        if (!isReadingAloud) {
            synth.cancel();
            return;
        }

        if (news.length > 0 && currentIndex < news.length) {
            const article = news[currentIndex];
            const titleUtterance = new SpeechSynthesisUtterance(article.title);
            const summaryUtterance = new SpeechSynthesisUtterance(article.summary);
            
            const selectedVoice = voices.find(v => v.voiceURI === selectedVoiceURI);
            if (selectedVoice) {
                titleUtterance.voice = selectedVoice;
                summaryUtterance.voice = selectedVoice;
            }
            
            titleUtterance.rate = speechRate;
            summaryUtterance.rate = speechRate;

            summaryUtterance.onend = () => {
                if (isReadingAloudRef.current) {
                     setTimeout(() => handleSwipe(), 3000);
                }
            };
            
            synth.cancel();
            synth.speak(titleUtterance);
            synth.speak(summaryUtterance);
        }

        return () => {
            synth.cancel();
        };
    }, [isReadingAloud, currentIndex, news, handleSwipe, voices, selectedVoiceURI, speechRate]);


    const getCardPosition = (index: number) => {
        if (index < currentIndex) return 'previous';
        if (index === currentIndex) return 'active';
        if (index === currentIndex + 1) return 'next';
        return 'gone';
    };

    const handleDragStart = (e: React.MouseEvent | React.TouchEvent) => {
        if (news.length === 0 || currentIndex >= news.length) return;
        setIsDragging(true);
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        dragStartRef.current = { x: clientX };
    };

    const handleDragMove = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isDragging || !dragStartRef.current) return;
        e.preventDefault();
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const dx = clientX - dragStartRef.current.x;
        setDragX(dx);
    };

    const handleDragEnd = () => {
        if (!isDragging) return;
        if (Math.abs(dragX) > SWIPE_THRESHOLD) {
            handleSwipe();
        }
        setIsDragging(false);
        setDragX(0);
        dragStartRef.current = null;
    };

    const toggleTheme = () => {
        setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
    };
    
    const toggleReadAloud = () => {
        if (!('speechSynthesis' in window)) {
            alert('Sorry, your browser does not support text-to-speech.');
            return;
        }
        setIsReadingAloud(prev => !prev);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-cyan-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 text-gray-800 dark:text-white flex flex-col items-center p-4 sm:p-6 font-sans transition-all duration-500">
            <header className="w-full max-w-md flex justify-between items-center mb-6">
                <div className="text-center flex-grow">
                   <h1 className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-cyan-600 to-blue-600 dark:from-cyan-400 dark:to-blue-400 bg-clip-text text-transparent drop-shadow-sm">Quick News</h1>
                   <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 font-medium">Your daily briefs, beautifully curated</p>
                </div>
                 <div className="flex items-center gap-2">
                    <button onClick={toggleReadAloud} className="p-2.5 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-white/60 dark:hover:bg-slate-700/60 backdrop-blur-sm transition-all duration-200 hover:scale-110 shadow-sm" aria-label="Toggle read aloud">
                        {isReadingAloud ? <SpeakerOnIcon /> : <SpeakerOffIcon />}
                    </button>
                    <button onClick={toggleTheme} className="p-2.5 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-white/60 dark:hover:bg-slate-700/60 backdrop-blur-sm transition-all duration-200 hover:scale-110 shadow-sm" aria-label="Toggle theme">
                        {theme === 'light' ? <MoonIcon /> : <SunIcon />}
                    </button>
                 </div>
            </header>

            <div className="w-full max-w-md flex justify-center bg-white/70 dark:bg-slate-800/70 backdrop-blur-md p-1.5 rounded-full mb-6 shadow-xl border border-white/20 dark:border-slate-700/50">
                {(Object.values(NewsCategory)).map(cat => {
                    const isDisabled = cat === NewsCategory.MY_COUNTRY && country === null;
                    return (
                        <button
                            key={cat}
                            disabled={isDisabled}
                            title={isDisabled ? 'Location permission needed' : ''}
                            onClick={() => setCategory(cat)}
                            className={`w-full py-2.5 px-3 text-xs sm:text-sm font-bold rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${category === cat ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg scale-105' : 'text-gray-600 dark:text-gray-300 hover:bg-white/50 dark:hover:bg-slate-700/50'} ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            {cat}
                        </button>
                    );
                })}
            </div>
            
            {isReadingAloud && (
                <div className="w-full max-w-md mx-auto my-2 p-4 bg-white/70 dark:bg-slate-800/70 backdrop-blur-md rounded-2xl flex flex-col sm:flex-row gap-4 items-center shadow-lg border border-white/20 dark:border-slate-700/50 animate-in fade-in slide-in-from-top-4 duration-300">
                    <div className="w-full sm:w-1/2">
                        <label htmlFor="voice-select" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">Voice</label>
                        <select
                            id="voice-select"
                            value={selectedVoiceURI || ''}
                            onChange={(e) => setSelectedVoiceURI(e.target.value)}
                            className="w-full bg-white/80 dark:bg-slate-700/80 text-gray-800 dark:text-white rounded-xl px-3 py-2.5 border border-gray-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-sm shadow-sm transition-all"
                        >
                            {voices.map(voice => (
                                <option key={voice.voiceURI} value={voice.voiceURI}>
                                    {`${voice.name} (${voice.lang})`}
                                </option>
                            ))}
                        </select>
                    </div>
                     <div className="w-full sm:w-1/2">
                         <label htmlFor="rate-slider" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                             Speed: <span className="font-bold text-cyan-600 dark:text-cyan-400">{speechRate.toFixed(1)}x</span>
                         </label>
                         <input
                            id="rate-slider"
                            type="range"
                            min="0.5"
                            max="2"
                            step="0.1"
                            value={speechRate}
                            onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gradient-to-r from-cyan-200 to-blue-200 dark:from-cyan-900 dark:to-blue-900 rounded-lg appearance-none cursor-pointer accent-cyan-600"
                         />
                    </div>
                </div>
            )}

            {category === NewsCategory.MY_COUNTRY && <p className="text-xs text-gray-600 dark:text-gray-400 mb-3 font-medium bg-white/50 dark:bg-slate-800/50 px-4 py-2 rounded-full shadow-sm">{locationStatus}</p>}

            {category === NewsCategory.MY_INTERESTS && (
                <InterestManager interests={interests} onInterestsChange={setInterests} />
            )}

            <main 
                className="flex-grow w-full max-w-md flex flex-col items-center justify-center h-auto"
                onMouseMove={handleDragMove}
                onMouseUp={handleDragEnd}
                onMouseLeave={handleDragEnd}
                onTouchMove={handleDragMove}
                onTouchEnd={handleDragEnd}
            >
                <div className="relative w-full min-h-[520px] flex-grow flex items-center justify-center mb-4">
                    {isLoading ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm rounded-2xl">
                            <LoadingIcon />
                            <p className="text-gray-600 dark:text-gray-400 mt-4 text-sm font-medium">Loading your news...</p>
                        </div>
                    ) : error ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl p-6 text-center shadow-xl border border-red-200 dark:border-red-900">
                            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
                                <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <p className="text-red-600 dark:text-red-400 font-bold text-lg">Oops! Something went wrong</p>
                            <p className="text-gray-600 dark:text-gray-300 text-sm mt-2 max-w-xs">{error}</p>
                            <button onClick={loadNews} className="mt-6 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold py-2.5 px-6 rounded-full transition-all duration-300 transform hover:scale-105 shadow-lg">
                                Try Again
                            </button>
                        </div>
                    ) : news.length > 0 ? (
                        news.map((article, index) => {
                            const position = getCardPosition(index);
                            const isActive = position === 'active';
                            return (
                                <div
                                    key={`${index}-${article.title}`}
                                    className="absolute w-full h-full"
                                    style={{ touchAction: 'none' }}
                                    onMouseDown={isActive ? handleDragStart : undefined}
                                    onTouchStart={isActive ? handleDragStart : undefined}
                                >
                                  <NewsCard 
                                    article={article} 
                                    position={position} 
                                    dragX={isActive ? dragX : 0} 
                                    isDragging={isActive ? isDragging : false} 
                                  />
                                </div>
                            );
                        })
                    ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-gray-200 dark:border-slate-700">
                           <svg className="w-16 h-16 text-gray-300 dark:text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                           </svg>
                           <p className="text-gray-500 dark:text-gray-400 font-medium">No news found for this category</p>
                        </div>
                    )}
                </div>

                {!isLoading && !error && news.length > 0 && (
                    <div className="text-center">
                        <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 font-medium">👆 Swipe or tap below</p>
                        <button 
                            onClick={handleSwipe}
                            className="w-52 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold py-3.5 px-8 rounded-full shadow-xl transition-all duration-300 transform hover:scale-105 hover:shadow-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-100 dark:focus-visible:ring-offset-slate-900 focus-visible:ring-cyan-500 relative overflow-hidden group"
                        >
                            <span className="relative z-10">Next Story →</span>
                            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-cyan-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        </button>
                    </div>
                )}
            </main>

            <footer className="w-full max-w-md mt-8 mb-4 text-center">
                <div className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm rounded-2xl px-6 py-4 shadow-lg border border-white/20 dark:border-slate-700/50">
                    <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center justify-center gap-2 mb-2">
                        Created with 
                        <svg className="w-4 h-4 text-red-500 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                        </svg>
                        by
                        <a 
                            href="https://www.ashishk.online/" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="font-bold bg-gradient-to-r from-cyan-600 to-blue-600 dark:from-cyan-400 dark:to-blue-400 bg-clip-text text-transparent hover:from-cyan-500 hover:to-blue-500 transition-all duration-300"
                        >
                            Ashish
                        </a>
                    </p>
                    <a 
                        href="https://www.ashishk.online/" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs text-gray-500 dark:text-gray-500 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors duration-200 flex items-center justify-center gap-1"
                    >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                        </svg>
                        www.ashishk.online
                    </a>
                </div>
            </footer>
        </div>
    );
};

export default App;