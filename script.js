document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const feedbackInput = document.getElementById('feedbackInput');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const clearBtn = document.getElementById('clearBtn');
    const exportBtn = document.getElementById('exportBtn');
    const themeToggle = document.getElementById('themeToggle');
    const clearHistoryBtn = document.getElementById('clearHistoryBtn');
    const results = document.getElementById('results');
    const history = document.getElementById('history');
    const historyList = document.getElementById('historyList');

    // Real-time elements
    const charCount = document.getElementById('charCount');
    const wordCount = document.getElementById('wordCount');
    const realTimeScore = document.getElementById('realTimeScore');

    // Gauge elements
    const gaugeFill = document.getElementById('gaugeFill');
    const gaugeScore = document.getElementById('gaugeScore');

    // Progress bars
    const positiveProgress = document.getElementById('positiveProgress');
    const negativeProgress = document.getElementById('negativeProgress');
    const neutralProgress = document.getElementById('neutralProgress');
    const positiveCount = document.getElementById('positiveCount');
    const negativeCount = document.getElementById('negativeCount');
    const neutralCount = document.getElementById('neutralCount');

    // Keywords and suggestions
    const keywords = document.getElementById('keywords');
    const suggestionText = document.getElementById('suggestionText');

    // Enhanced keyword dictionaries with intensity
    const sentimentWords = {
        positive: {
            high: ['amazing', 'excellent', 'fantastic', 'brilliant', 'outstanding', 'phenomenal', 'incredible', 'superb', 'magnificent', 'splendid'],
            medium: ['good', 'great', 'awesome', 'wonderful', 'perfect', 'love', 'like', 'happy', 'joy', 'positive', 'best', 'delightful', 'pleased'],
            low: ['nice', 'fine', 'okay', 'decent', 'satisfactory', 'acceptable', 'alright']
        },
        negative: {
            high: ['terrible', 'awful', 'horrible', 'disastrous', 'catastrophic', 'appalling', 'dreadful', 'atrocious', 'abominable', 'execrable'],
            medium: ['bad', 'hate', 'dislike', 'angry', 'worst', 'poor', 'disappointing', 'negative', 'frustrated', 'annoyed', 'upset'],
            low: ['sad', 'mediocre', 'subpar', 'inadequate', 'unsatisfactory', 'lacking', 'deficient']
        },
        neutral: ['okay', 'average', 'normal', 'standard', 'typical', 'regular', 'ordinary', 'common']
    };

    const emotions = {
        joy: ['happy', 'joy', 'delight', 'ecstatic', 'thrilled', 'excited', 'cheerful', 'gleeful'],
        anger: ['angry', 'furious', 'irate', 'enraged', 'livid', 'outraged', 'indignant'],
        sadness: ['sad', 'depressed', 'gloomy', 'melancholy', 'sorrowful', 'heartbroken'],
        fear: ['scared', 'afraid', 'terrified', 'frightened', 'anxious', 'worried'],
        surprise: ['surprised', 'shocked', 'astonished', 'amazed', 'stunned'],
        disgust: ['disgusted', 'repulsed', 'revolted', 'nauseated', 'sickened']
    };

    // State
    let analysisHistory = JSON.parse(localStorage.getItem('vibeAnalysisHistory')) || [];
    let isDarkMode = localStorage.getItem('darkMode') === 'true';

    // Initialize
    init();

    function init() {
        setupEventListeners();
        updateTheme();
        loadHistory();
        updateRealTimeStats();
    }

    function setupEventListeners() {
        feedbackInput.addEventListener('input', updateRealTimeStats);
        analyzeBtn.addEventListener('click', performAnalysis);
        clearBtn.addEventListener('click', clearAnalysis);
        exportBtn.addEventListener('click', exportResults);
        themeToggle.addEventListener('click', toggleTheme);
        clearHistoryBtn.addEventListener('click', clearHistory);
    }

    function updateRealTimeStats() {
        const text = feedbackInput.value;
        const chars = text.length;
        const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;

        charCount.textContent = `Characters: ${chars}`;
        wordCount.textContent = `Words: ${words}`;

        if (text.trim() !== '') {
            const realTimeAnalysis = analyzeText(text);
            realTimeScore.textContent = `Vibe: ${realTimeAnalysis.overall.sentiment} (${realTimeAnalysis.overall.score.toFixed(1)}%)`;
        } else {
            realTimeScore.textContent = 'Vibe: Analyzing...';
        }
    }

    function analyzeText(text) {
        const words = text.toLowerCase().split(/\s+/).filter(word => word.length > 0);
        let scores = { positive: 0, negative: 0, neutral: 0 };
        let intensities = { high: 0, medium: 0, low: 0 };
        let foundKeywords = [];
        let detectedEmotions = [];
        let wordFreq = {};

        words.forEach(word => {
            const cleanWord = word.replace(/[^\w]/g, '');
            if (cleanWord.length < 2) return;

            // Count word frequency
            wordFreq[cleanWord] = (wordFreq[cleanWord] || 0) + 1;

            // Check sentiment
            for (const [sentiment, levels] of Object.entries(sentimentWords)) {
                for (const [level, wordList] of Object.entries(levels)) {
                    if (wordList.includes(cleanWord)) {
                        scores[sentiment]++;
                        intensities[level]++;
                        foundKeywords.push({ word: cleanWord, sentiment, intensity: level });
                        break;
                    }
                }
            }

            // Check emotions
            for (const [emotion, wordList] of Object.entries(emotions)) {
                if (wordList.includes(cleanWord) && !detectedEmotions.includes(emotion)) {
                    detectedEmotions.push(emotion);
                }
            }
        });

        const totalWords = words.length;
        const totalSentiment = scores.positive + scores.negative + scores.neutral;

        // Calculate weighted score
        const weightedScore = totalSentiment > 0 ?
            ((scores.positive * 1 + scores.neutral * 0.5 - scores.negative * 1) / totalSentiment) * 100 : 0;

        let overallSentiment = 'neutral';
        if (weightedScore > 20) overallSentiment = 'positive';
        else if (weightedScore < -20) overallSentiment = 'negative';

        return {
            scores,
            intensities,
            keywords: foundKeywords,
            emotions: detectedEmotions,
            wordFreq,
            overall: {
                score: weightedScore,
                sentiment: overallSentiment
            },
            stats: {
                totalWords,
                totalSentiment
            }
        };
    }

    function performAnalysis() {
        const text = feedbackInput.value.trim();
        if (text === '') {
            alert('Please enter some feedback to analyze!');
            return;
        }

        const analysis = analyzeText(text);
        displayResults(analysis);
        saveToHistory(text, analysis);
        results.classList.remove('hidden');
        history.classList.remove('hidden');
    }

    function displayResults(analysis) {
        // Update gauge
        const score = analysis.overall.score;
        const gaugePercentage = Math.min(Math.max((score + 100) / 2, 0), 100);
        gaugeFill.style.width = `${gaugePercentage}%`;
        gaugeScore.textContent = `${score.toFixed(1)}%`;

        // Update progress bars with animation
        animateProgressBar(positiveProgress, (analysis.scores.positive / Math.max(analysis.stats.totalSentiment, 1)) * 100);
        animateProgressBar(negativeProgress, (analysis.scores.negative / Math.max(analysis.stats.totalSentiment, 1)) * 100);
        animateProgressBar(neutralProgress, (analysis.scores.neutral / Math.max(analysis.stats.totalSentiment, 1)) * 100);

        positiveCount.textContent = analysis.scores.positive;
        negativeCount.textContent = analysis.scores.negative;
        neutralCount.textContent = analysis.scores.neutral;

        // Keywords
        keywords.innerHTML = '<h3>Key Words Found:</h3>' +
            analysis.keywords.map(k => `<span class="keyword ${k.sentiment} ${k.intensity}">${k.word}</span>`).join('');

        // Suggestions
        const suggestions = generateSuggestions(analysis);
        suggestionText.innerHTML = suggestions.join('<br>');
    }

    function animateProgressBar(bar, percentage) {
        bar.style.width = '0%';
        setTimeout(() => {
            bar.style.transition = 'width 1s ease-in-out';
            bar.style.width = `${percentage}%`;
        }, 100);
    }

    function generateSuggestions(analysis) {
        const suggestions = [];
        const sentiment = analysis.overall.sentiment;
        const score = analysis.overall.score;

        if (sentiment === 'positive') {
            suggestions.push("🎉 Great feedback! Keep up the good work.");
            if (score > 50) suggestions.push("🌟 Your enthusiasm is contagious!");
        } else if (sentiment === 'negative') {
            suggestions.push("😔 We're sorry to hear that. Let's work on improving.");
            if (Math.abs(score) > 50) suggestions.push("📞 Consider reaching out for direct support.");
        } else {
            suggestions.push("🤔 Your feedback is balanced. Any specific areas to focus on?");
        }

        if (analysis.emotions.length > 0) {
            suggestions.push(`💭 Detected emotions: ${analysis.emotions.join(', ')}`);
        }

        if (analysis.intensities.high > 0) {
            suggestions.push("🔥 Strong language detected - your feelings are clear!");
        }

        return suggestions;
    }

    function saveToHistory(text, analysis) {
        const historyItem = {
            timestamp: new Date().toISOString(),
            text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
            score: analysis.overall.score,
            sentiment: analysis.overall.sentiment
        };

        analysisHistory.unshift(historyItem);
        if (analysisHistory.length > 10) analysisHistory.pop();

        localStorage.setItem('vibeAnalysisHistory', JSON.stringify(analysisHistory));
        loadHistory();
    }

    function loadHistory() {
        historyList.innerHTML = '';
        analysisHistory.forEach((item, index) => {
            const historyItem = document.createElement('div');
            historyItem.className = 'history-item';
            historyItem.innerHTML = `
                <div class="history-text">${item.text}</div>
                <div class="history-score sentiment-${item.sentiment}">${item.score.toFixed(1)}% (${item.sentiment})</div>
                <div class="history-date">${new Date(item.timestamp).toLocaleString()}</div>
            `;
            historyList.appendChild(historyItem);
        });
    }

    function clearAnalysis() {
        feedbackInput.value = '';
        results.classList.add('hidden');
        updateRealTimeStats();
    }

    function exportResults() {
        if (results.classList.contains('hidden')) {
            alert('Please analyze some feedback first!');
            return;
        }

        const text = feedbackInput.value;
        const analysis = analyzeText(text);

        const exportData = {
            timestamp: new Date().toISOString(),
            input: text,
            analysis: analysis
        };

        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `vibe-analysis-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    function toggleTheme() {
        isDarkMode = !isDarkMode;
        localStorage.setItem('darkMode', isDarkMode);
        updateTheme();
    }

    function updateTheme() {
        document.body.classList.toggle('dark-mode', isDarkMode);
        themeToggle.textContent = isDarkMode ? '☀️ Light Mode' : '🌙 Dark Mode';
    }

    function clearHistory() {
        if (confirm('Are you sure you want to clear all analysis history?')) {
            analysisHistory = [];
            localStorage.removeItem('vibeAnalysisHistory');
            loadHistory();
        }
    }
});