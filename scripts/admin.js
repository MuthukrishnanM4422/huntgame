// admin.js - FIXED NUMBER HUNT COMPLETION AND DISPLAY
class GameAdmin {
    constructor() {
        this.currentGame = null;
        this.questions = [];
        this.players = {};
        this.currentQuestionIndex = -1;
        this.gameState = 'waiting';
        this.timer = null;
        this.timeLeft = 0;
        this.questionResults = [];
        this.autoEndTimer = null;
        this.questionStartTime = null;
        this.elapsedTime = 0;
        this.lastTickTime = 0;
        this.gameMode = 'quiz';
        this.numberHuntMaxNumber = 50;
        this.numberHuntStartTime = null;
        this.numberHuntTimer = null;
        this.completionAnnounced = false;
        
        this.init();
    }

    async init() {
        console.log('🎮 Initializing Game Admin...');
        
        let retryCount = 0;
        const maxRetries = 10;
        
        while (retryCount < maxRetries) {
            if (window.sharedStorage && 
                typeof window.sharedStorage.waitForInitialization === 'function' &&
                typeof window.sharedStorage.listenToData === 'function') {
                console.log('✅ sharedStorage is ready with all methods');
                break;
            }
            
            console.log(`⏳ Waiting for sharedStorage... (attempt ${retryCount + 1}/${maxRetries})`);
            await new Promise(resolve => setTimeout(resolve, 1000));
            retryCount++;
        }
        
        if (retryCount >= maxRetries) {
            console.error('❌ sharedStorage not available after maximum retries');
            alert('System initialization failed. Please refresh the page.');
            return;
        }
        
        try {
            await window.sharedStorage.waitForInitialization();
            console.log('✅ Firebase ready, setting up admin...');
        } catch (error) {
            console.error('❌ Error waiting for Firebase:', error);
        }
        
        await this.setupEventListeners();
        await this.loadExistingGame();
        console.log('✅ Game Admin fully initialized');
    }

    async setupEventListeners() {
        console.log('🔧 Setting up event listeners...');
        await new Promise(resolve => setTimeout(resolve, 500));
        
        this.setupPlayerListeners();
        this.setupAnswerListeners();
        this.setupNumberHuntListeners();
    }

    setupPlayerListeners() {
        console.log('👥 Setting up player listeners...');
        
        if (window.sharedStorage && typeof window.sharedStorage.listenToData === 'function') {
            try {
                window.sharedStorage.listenToData('games', (games) => {
                    if (!games) return;
                    
                    const currentGamePin = this.currentGame?.pin;
                    if (currentGamePin && games[currentGamePin]) {
                        this.players = games[currentGamePin].players || {};
                        this.updatePlayersDisplay();
                        this.updateLeaderboard();
                        this.updatePlayersTabLeaderboard();
                    }
                });
                console.log('✅ Player listeners setup successfully');
            } catch (error) {
                console.error('❌ Error setting up player listeners:', error);
            }
        } else {
            setTimeout(() => this.setupPlayerListeners(), 1000);
        }
    }

    setupAnswerListeners() {
        console.log('📝 Setting up answer listeners...');
        
        if (window.sharedStorage && typeof window.sharedStorage.listenToData === 'function') {
            try {
                window.sharedStorage.listenToData(`games/${this.currentGame?.pin}/currentQuestion/answers`, (answers) => {
                    if (answers && this.gameState === 'playing' && this.gameMode === 'quiz') {
                        this.updateAnswerStats(answers);
                        this.checkAllPlayersAnswered(answers);
                    }
                });
                console.log('✅ Answer listeners setup successfully');
            } catch (error) {
                console.error('❌ Error setting up answer listeners:', error);
            }
        } else {
            setTimeout(() => this.setupAnswerListeners(), 1000);
        }
    }

    setupNumberHuntListeners() {
        console.log('🔢 Setting up Number Hunt listeners...');
        
        if (window.sharedStorage && typeof window.sharedStorage.listenToData === 'function') {
            try {
                window.sharedStorage.listenToData(`games/${this.currentGame?.pin}/numberHunt/progress`, (progress) => {
                    if (progress && this.gameState === 'playing' && this.gameMode === 'numberHunt') {
                        console.log('🔢 Number Hunt progress update received:', progress);
                        this.updateNumberHuntProgress(progress);
                        this.checkNumberHuntCompletion(progress);
                    }
                });
                console.log('✅ Number Hunt listeners setup successfully');
            } catch (error) {
                console.error('❌ Error setting up Number Hunt listeners:', error);
            }
        } else {
            setTimeout(() => this.setupNumberHuntListeners(), 1000);
        }
    }

    // FIXED: Update Number Hunt progress
    updateNumberHuntProgress(progress) {
        const players = Object.values(this.players);
        
        players.forEach(player => {
            const playerProgress = progress[player.id];
            if (playerProgress) {
                console.log(`🔢 Updating progress for ${player.name}:`, playerProgress);
                
                // Update player progress
                player.numberHuntProgress = playerProgress;
                
                // Calculate score based on numbers found
                const numbersFound = Math.min(playerProgress.currentNumber - 1, this.numberHuntMaxNumber);
                player.score = numbersFound * 10;
                
                // Update completion status
                if (playerProgress.currentNumber > this.numberHuntMaxNumber && !player.numberHuntCompleted) {
                    player.numberHuntCompleted = true;
                    player.completionTime = playerProgress.completionTime || (Date.now() - this.numberHuntStartTime);
                    
                    // Add time bonus for completion
                    const timeBonus = Math.max(0, 1000 - Math.floor(player.completionTime / 100));
                    player.score += timeBonus;
                    
                    console.log(`🎉 Player ${player.name} completed Number Hunt!`);
                }
            }
        });

        this.updateLeaderboard();
        this.updatePlayersTabLeaderboard();
    }

    // FIXED: Check if any player has completed the Number Hunt
    checkNumberHuntCompletion(progress) {
        const players = Object.values(this.players);
        let anyCompleted = false;

        players.forEach(player => {
            const playerProgress = progress[player.id];
            if (playerProgress && playerProgress.currentNumber > this.numberHuntMaxNumber && !player.numberHuntCompleted) {
                anyCompleted = true;
                
                player.numberHuntCompleted = true;
                player.completionTime = playerProgress.completionTime || (Date.now() - this.numberHuntStartTime);
                
                // Calculate final score
                const timeBonus = Math.max(0, 1000 - Math.floor(player.completionTime / 100));
                player.score = (this.numberHuntMaxNumber * 10) + timeBonus;
                
                console.log(`🎉 Player ${player.name} completed Number Hunt in ${this.formatTime(player.completionTime)}`);
                
                // Update player data in Firebase
                window.sharedStorage.updateData(`games/${this.currentGame.pin}/players/${player.id}`, player);
            }
        });

        // Auto-end game if any player has completed
        if (anyCompleted && this.numberHuntTimer && !this.completionAnnounced) {
            this.completionAnnounced = true;
            console.log('🏁 Number Hunt completed by at least one player, ending game in 1 second...');
            
            this.updateGameCompletionStatus();
            
            setTimeout(() => {
                this.endGame();
            }, 1000);
        }
    }

    updateGameCompletionStatus() {
        const completedPlayers = Object.values(this.players).filter(p => p.numberHuntCompleted);
        if (completedPlayers.length > 0) {
            const fastestPlayer = completedPlayers.sort((a, b) => a.completionTime - b.completionTime)[0];
            
            window.sharedStorage.updateData(`games/${this.currentGame.pin}`, {
                numberHuntCompleted: true,
                fastestPlayer: fastestPlayer.name,
                fastestTime: fastestPlayer.completionTime,
                completedAt: Date.now()
            });
        }
    }

    // FIXED: Update players tab leaderboard
    updatePlayersTabLeaderboard() {
        const leaderboardContainer = document.getElementById('players-leaderboard');
        let players = [];
        
        if (this.gameMode === 'quiz') {
            players = Object.values(this.players).sort((a, b) => (b.score || 0) - (a.score || 0));
        } else {
            players = Object.values(this.players).sort((a, b) => {
                if (a.numberHuntCompleted && !b.numberHuntCompleted) return -1;
                if (!a.numberHuntCompleted && b.numberHuntCompleted) return 1;
                if (a.numberHuntCompleted && b.numberHuntCompleted) {
                    return a.completionTime - b.completionTime;
                }
                const aProgress = a.numberHuntProgress?.currentNumber || 0;
                const bProgress = b.numberHuntProgress?.currentNumber || 0;
                if (bProgress !== aProgress) return bProgress - aProgress;
                return (b.score || 0) - (a.score || 0);
            });
        }
        
        if (players.length === 0) {
            leaderboardContainer.innerHTML = '<p class="no-data">No players yet</p>';
            return;
        }

        leaderboardContainer.innerHTML = `
            <h4>🏆 Current Overall Leaderboard</h4>
            ${players.map((player, index) => {
                let medal = '';
                if (index === 0) medal = '🥇';
                else if (index === 1) medal = '🥈';
                else if (index === 2) medal = '🥉';
                
                let performanceText = '';
                if (this.gameMode === 'quiz') {
                    const performance = this.getPlayerQuestionPerformance(player.id);
                    performanceText = performance ? `<br><small>${performance.correct}/${performance.total} correct</small>` : '';
                } else {
                    const progress = player.numberHuntProgress?.currentNumber || 0;
                    const numbersFound = Math.min(progress - 1, this.numberHuntMaxNumber);
                    if (player.numberHuntCompleted) {
                        performanceText = `<br><small>✅ COMPLETED in ${this.formatTime(player.completionTime)}</small>`;
                    } else {
                        performanceText = `<br><small>Progress: ${numbersFound}/${this.numberHuntMaxNumber}</small>`;
                    }
                }
                
                return `
                    <div class="leaderboard-item ${index < 3 ? 'top-three' : ''}">
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <span class="position">${medal} ${index + 1}</span>
                            <span>${player.name}${performanceText}</span>
                        </div>
                        <div style="font-weight: bold;">${player.score || 0} pts</div>
                    </div>
                `;
            }).join('')}
            
            ${this.gameMode === 'numberHunt' && players.some(p => p.numberHuntCompleted) ? `
                <div style="margin-top: 15px; padding: 10px; background: var(--success); color: #000; border-radius: 8px; text-align: center;">
                    <strong>🎉 Number Hunt Completed!</strong>
                    <br>
                    <small>Game ending in 1 second...</small>
                </div>
            ` : ''}
        `;
        
        this.updateCurrentQuestionResults();
        this.updateGameProgress();
        this.updatePlayersQuestionResults();
    }

    updateCurrentQuestionResults() {
        const resultsContainer = document.getElementById('current-question-results');
        const resultsCard = document.getElementById('current-question-results-card');
        
        if (this.gameMode === 'quiz' && this.currentQuestionIndex >= 0 && this.questionResults.length > this.currentQuestionIndex) {
            const currentResult = this.questionResults[this.currentQuestionIndex];
            const correctPlayers = currentResult.playerResults.filter(p => p.correct);
            
            resultsCard.style.display = 'block';
            resultsContainer.innerHTML = `
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin: 15px 0;">
                    <div style="text-align: center; padding: 15px; background: #2a2a2a; border-radius: 8px;">
                        <div style="font-size: 1.8em; color: var(--primary);">${currentResult.answeredPlayers}</div>
                        <div>Players Answered</div>
                    </div>
                    <div style="text-align: center; padding: 15px; background: #2a2a2a; border-radius: 8px;">
                        <div style="font-size: 1.8em; color: var(--success);">${correctPlayers.length}</div>
                        <div>Correct Answers</div>
                    </div>
                    <div style="text-align: center; padding: 15px; background: #2a2a2a; border-radius: 8px;">
                        <div style="font-size: 1.8em; color: var(--danger);">${currentResult.answeredPlayers - correctPlayers.length}</div>
                        <div>Incorrect Answers</div>
                    </div>
                    <div style="text-align: center; padding: 15px; background: #2a2a2a; border-radius: 8px;">
                        <div style="font-size: 1.8em; color: var(--warning);">${Math.round((correctPlayers.length / currentResult.answeredPlayers) * 100) || 0}%</div>
                        <div>Accuracy Rate</div>
                    </div>
                </div>
            `;
        } else {
            resultsCard.style.display = 'none';
            resultsContainer.innerHTML = '<p class="no-data">No question active or results available</p>';
        }
    }

    updateGameProgress() {
        const progressContainer = document.getElementById('game-progress');
        const progressCard = document.getElementById('game-progress-card');
        
        if (this.gameState === 'playing' || this.gameState === 'finished') {
            progressCard.style.display = 'block';
            
            if (this.gameMode === 'quiz') {
                const totalQuestions = this.questions.length;
                const completedQuestions = this.currentQuestionIndex + 1;
                const progressPercentage = totalQuestions > 0 ? Math.round((completedQuestions / totalQuestions) * 100) : 0;
                
                progressContainer.innerHTML = `
                    <div style="margin: 15px 0;">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                            <span>Game Progress:</span>
                            <span><strong>${completedQuestions}/${totalQuestions}</strong> questions (${progressPercentage}%)</span>
                        </div>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${progressPercentage}%; background: var(--primary);"></div>
                        </div>
                    </div>
                `;
            } else {
                const players = Object.values(this.players);
                const totalPlayers = players.length;
                const completedPlayers = players.filter(p => p.numberHuntCompleted).length;
                const progressPercentage = totalPlayers > 0 ? Math.round((completedPlayers / totalPlayers) * 100) : 0;
                
                progressContainer.innerHTML = `
                    <div style="margin: 15px 0;">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                            <span>Game Progress:</span>
                            <span><strong>${completedPlayers}/${totalPlayers}</strong> players completed (${progressPercentage}%)</span>
                        </div>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${progressPercentage}%; background: var(--primary);"></div>
                        </div>
                        ${completedPlayers > 0 ? `
                            <div style="margin-top: 10px; padding: 8px; background: var(--success); color: #000; border-radius: 5px; text-align: center;">
                                <strong>${completedPlayers} player${completedPlayers !== 1 ? 's' : ''} completed!</strong>
                            </div>
                        ` : ''}
                    </div>
                `;
            }
        } else {
            progressCard.style.display = 'none';
            progressContainer.innerHTML = '<p class="no-data">Game not started</p>';
        }
    }

    updatePlayersQuestionResults() {
        const resultsContainer = document.getElementById('players-question-results');
        const resultsCard = document.getElementById('players-question-results-card');
        
        if (this.gameMode === 'quiz' && this.questionResults.length > 0) {
            resultsCard.style.display = 'block';
            resultsContainer.innerHTML = this.questionResults.map((result, qIndex) => {
                const correctPercentage = result.answeredPlayers > 0 ? Math.round((result.playerResults.filter(p => p.correct).length / result.answeredPlayers) * 100) : 0;
                return `
                    <details style="margin: 10px 0; background: #2a2a2a; padding: 15px; border-radius: 8px;">
                        <summary style="font-weight: bold; cursor: pointer;">
                            Question ${qIndex + 1}: ${result.questionText}
                            <span style="float: right; color: var(--${correctPercentage >= 70 ? 'success' : correctPercentage >= 40 ? 'warning' : 'danger'});">
                                ${correctPercentage}% correct
                            </span>
                        </summary>
                        <div style="margin-top: 10px;">
                            <p><strong>Correct Answer:</strong> ${String.fromCharCode(65 + result.correctAnswer)}. ${result.correctAnswerText}</p>
                            <p><strong>Players Correct:</strong> ${result.playerResults.filter(p => p.correct).length} / ${result.answeredPlayers}</p>
                        </div>
                    </details>
                `;
            }).join('');
        } else {
            resultsCard.style.display = 'none';
            resultsContainer.innerHTML = '<p class="no-data">No question results available yet</p>';
        }
    }

    checkAllPlayersAnswered(answers) {
        if (!this.currentGame || !this.players) return;
        
        const totalPlayers = Object.keys(this.players).length;
        const answeredPlayers = Object.keys(answers).length;
        
        console.log(`📊 Answer progress: ${answeredPlayers}/${totalPlayers} players answered`);
        
        this.updateAnswerProgress(answeredPlayers, totalPlayers);
        
        if (answeredPlayers >= totalPlayers && totalPlayers > 0) {
            console.log('🎯 All players have answered! Auto-ending question...');
            if (this.autoEndTimer) {
                clearTimeout(this.autoEndTimer);
            }
            this.autoEndTimer = setTimeout(() => {
                this.endQuestion();
            }, 1000);
        }
    }

    updateAnswerProgress(answered, total) {
        const progressElement = document.getElementById('answer-progress');
        if (!progressElement) return;
        
        const percentage = total > 0 ? Math.round((answered / total) * 100) : 0;
        progressElement.innerHTML = `
            <div style="margin: 15px 0; padding: 15px; background: #2a2a2a; border-radius: 10px; border: 2px solid var(--primary);">
                <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                    <span>📊 Answer Progress:</span>
                    <span><strong>${answered}/${total}</strong> players (${percentage}%)</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${percentage}%; background: var(--primary);"></div>
                </div>
                ${percentage === 100 ? '<div style="color: var(--success); margin-top: 8px; font-weight: bold;">✅ All players answered! Moving to next question...</div>' : ''}
            </div>
        `;
    }

    async createNewGame() {
        const gameName = document.getElementById('game-name').value.trim();
        if (!gameName) {
            alert('Please enter a game name');
            return;
        }

        if (!window.sharedStorage || typeof window.sharedStorage.generateGamePin !== 'function') {
            alert('System not ready yet. Please wait a moment and try again.');
            return;
        }

        this.gameMode = document.getElementById('game-mode').value;
        
        if (this.gameMode === 'numberHunt') {
            this.numberHuntMaxNumber = parseInt(document.getElementById('number-hunt-difficulty').value);
        }

        const gamePin = window.sharedStorage.generateGamePin();
        
        this.currentGame = {
            pin: gamePin,
            name: gameName,
            gameMode: this.gameMode,
            numberHuntMaxNumber: this.numberHuntMaxNumber,
            created: Date.now(),
            state: 'waiting',
            players: {},
            questions: [],
            currentQuestion: null
        };

        try {
            await window.sharedStorage.writeData(`games/${gamePin}`, this.currentGame);
            
            document.getElementById('current-game-pin').textContent = gamePin;
            document.getElementById('share-pin-input').value = gamePin;
            document.getElementById('game-info').innerHTML = `
                <p><strong>Game:</strong> ${gameName}</p>
                <p><strong>Mode:</strong> ${this.gameMode === 'quiz' ? '🧠 Quiz Game' : '🔢 Number Hunt'}</p>
                <p><strong>Created:</strong> ${new Date().toLocaleString()}</p>
                <p><strong>Status:</strong> <span class="status-waiting">Waiting for players</span></p>
            `;

            this.questions = [];
            this.questionResults = [];
            this.completionAnnounced = false;
            this.updateQuestionsDisplay();
            
            console.log(`🎮 Game created: ${gameName} (PIN: ${gamePin}, Mode: ${this.gameMode})`);
            alert(`🎮 Game Created!\n\nGame PIN: ${gamePin}\nGame Mode: ${this.gameMode === 'quiz' ? 'Quiz Game' : 'Number Hunt'}\n\nShare this PIN with players on any device!`);
            
        } catch (error) {
            console.error('❌ Failed to create game:', error);
            alert('Failed to create game. Please check your connection.');
        }
    }

    async addQuestion() {
        if (!this.currentGame) {
            alert('Please create a game first');
            return;
        }

        const questionText = document.getElementById('question-text').value.trim();
        const options = [
            document.getElementById('option1').value.trim(),
            document.getElementById('option2').value.trim(),
            document.getElementById('option3').value.trim(),
            document.getElementById('option4').value.trim()
        ];
        const correctAnswer = parseInt(document.getElementById('correct-answer').value);
        const storeCorrectAnswer = correctAnswer - 1;
        const timeLimit = parseInt(document.getElementById('time-limit').value);

        if (!questionText || options.some(opt => !opt)) {
            alert('Please fill in all fields');
            return;
        }

        const question = {
            id: 'q' + Date.now(),
            text: questionText,
            options: options,
            correctAnswer: storeCorrectAnswer,
            timeLimit: timeLimit,
            added: Date.now()
        };

        this.questions.push(question);
        
        await window.sharedStorage.updateData(`games/${this.currentGame.pin}`, {
            questions: this.questions
        });

        this.updateQuestionsDisplay();
        this.clearQuestionForm();
        
        console.log(`❓ Question added: ${questionText}`);
        alert('✅ Question added successfully!');
    }

    updateQuestionsDisplay() {
        const container = document.getElementById('questions-list');
        
        if (this.questions.length === 0) {
            container.innerHTML = '<p class="no-data">No questions added yet</p>';
            return;
        }

        container.innerHTML = this.questions.map((q, index) => `
            <div class="question-item">
                <h4>Question ${index + 1}: ${q.text}</h4>
                <ol type="A">
                    ${q.options.map((opt, i) => `
                        <li class="${i === q.correctAnswer ? 'correct-answer' : ''}">
                            ${opt} ${i === q.correctAnswer ? '✅' : ''}
                        </li>
                    `).join('')}
                </ol>
                <p><small>Time limit: ${q.timeLimit}s | Correct: Option ${String.fromCharCode(65 + q.correctAnswer)}</small></p>
                <button onclick="admin.removeQuestion(${index})" class="danger small">Remove</button>
            </div>
        `).join('');
    }

    clearQuestionForm() {
        document.getElementById('question-text').value = '';
        document.getElementById('option1').value = '';
        document.getElementById('option2').value = '';
        document.getElementById('option3').value = '';
        document.getElementById('option4').value = '';
        document.getElementById('correct-answer').value = '1';
        document.getElementById('time-limit').value = '20';
    }

    async removeQuestion(index) {
        if (confirm('Are you sure you want to remove this question?')) {
            this.questions.splice(index, 1);
            await window.sharedStorage.updateData(`games/${this.currentGame.pin}`, {
                questions: this.questions
            });
            this.updateQuestionsDisplay();
        }
    }

    updatePlayersDisplay() {
        const container = document.getElementById('players-list');
        const players = Object.values(this.players);
        
        if (players.length === 0) {
            container.innerHTML = '<p class="no-data">No players have joined yet</p>';
            return;
        }

        container.innerHTML = `
            <div class="player-count">👥 ${players.length} Player${players.length !== 1 ? 's' : ''} Joined</div>
            ${players.map(player => {
                let performanceText = '';
                if (this.gameMode === 'quiz') {
                    const questionPerformance = this.getPlayerQuestionPerformance(player.id);
                    performanceText = questionPerformance ? `
                        <div class="player-performance">
                            <small>Correct: ${questionPerformance.correct}/${questionPerformance.total} questions</small>
                        </div>
                    ` : '';
                } else {
                    const progress = player.numberHuntProgress?.currentNumber || 0;
                    const numbersFound = Math.min(progress - 1, this.numberHuntMaxNumber);
                    if (player.numberHuntCompleted) {
                        performanceText = `
                            <div class="player-performance">
                                <small>✅ COMPLETED in ${this.formatTime(player.completionTime)}</small>
                            </div>
                        `;
                    } else {
                        performanceText = `
                            <div class="player-performance">
                                <small>Progress: ${numbersFound}/${this.numberHuntMaxNumber} numbers</small>
                            </div>
                        `;
                    }
                }
                
                return `
                    <div class="player-card">
                        <div class="player-name">${player.name}</div>
                        <div class="player-status ${player.status || 'waiting'}">
                            ${player.status === 'playing' ? '🎮 Playing' : '⏳ Waiting'}
                        </div>
                        <div class="player-score">Score: ${player.score || 0}</div>
                        ${performanceText}
                    </div>
                `;
            }).join('')}
        `;
    }

    formatTime(milliseconds) {
        return (milliseconds / 1000).toFixed(2) + 's';
    }

    getPlayerQuestionPerformance(playerId) {
        if (!this.questionResults.length) return null;
        
        let correct = 0;
        let total = 0;
        
        this.questionResults.forEach(questionResult => {
            const playerResult = questionResult.playerResults.find(p => p.playerId === playerId);
            if (playerResult) {
                total++;
                if (playerResult.correct) correct++;
            }
        });
        
        return { correct, total };
    }

    async startGame() {
        if (!this.currentGame) {
            alert('Please create a game first');
            return;
        }

        if (this.gameMode === 'quiz' && this.questions.length === 0) {
            alert('Please add questions first for Quiz Game');
            return;
        }

        if (Object.keys(this.players).length === 0) {
            alert('No players have joined yet');
            return;
        }

        this.gameState = 'playing';
        this.currentQuestionIndex = -1;
        this.questionResults = [];
        this.completionAnnounced = false;

        await window.sharedStorage.deleteData(`games/${this.currentGame.pin}/stopSignal`);

        await window.sharedStorage.updateData(`games/${this.currentGame.pin}`, {
            state: 'playing',
            startTime: Date.now(),
            gameMode: this.gameMode
        });

        document.getElementById('start-btn').classList.add('hidden');
        document.getElementById('next-btn').classList.remove('hidden');
        document.getElementById('end-btn').classList.remove('hidden');

        if (typeof playGameStartSound === 'function') {
            playGameStartSound();
        }

        if (typeof window.ttsEnabled === 'function' && window.ttsEnabled()) {
            setTimeout(() => {
                speakText(`Game starting! ${this.gameMode === 'quiz' ? 'Get ready for the first question.' : 'Get ready for Number Hunt!'}`);
            }, 500);
        }

        if (this.gameMode === 'quiz') {
            await this.nextQuestion();
        } else {
            await this.startNumberHunt();
        }
    }

    async startNumberHunt() {
        console.log('🔢 Starting Number Hunt game...');
        
        this.numberHuntStartTime = Date.now();
        
        const progress = {};
        Object.keys(this.players).forEach(playerId => {
            progress[playerId] = {
                currentNumber: 1,
                startTime: this.numberHuntStartTime,
                completed: false
            };
        });

        await window.sharedStorage.writeData(`games/${this.currentGame.pin}/numberHunt/progress`, progress);
        
        await window.sharedStorage.updateData(`games/${this.currentGame.pin}`, {
            numberHuntStarted: true,
            numberHuntStartTime: this.numberHuntStartTime,
            numberHuntCompleted: false
        });

        document.getElementById('current-question-display').classList.add('hidden');
        document.getElementById('number-hunt-display').classList.remove('hidden');

        this.startNumberHuntTimer();

        console.log('🔢 Number Hunt started');
    }

    startNumberHuntTimer() {
        this.elapsedTime = 0;
        document.getElementById('number-hunt-timer').textContent = this.formatTime(this.elapsedTime);
        
        if (this.numberHuntTimer) clearInterval(this.numberHuntTimer);
        
        this.numberHuntTimer = setInterval(() => {
            this.elapsedTime += 1000;
            document.getElementById('number-hunt-timer').textContent = this.formatTime(this.elapsedTime);
        }, 1000);
    }

    async nextQuestion() {
        this.currentQuestionIndex++;
        
        if (this.currentQuestionIndex >= this.questions.length) {
            await this.endGame();
            return;
        }

        const question = this.questions[this.currentQuestionIndex];
        this.timeLeft = question.timeLimit;
        this.questionStartTime = Date.now();
        this.elapsedTime = 0;

        console.log(`🎯 Starting question ${this.currentQuestionIndex + 1}:`, question);

        await window.sharedStorage.updateData(`games/${this.currentGame.pin}/currentQuestion/answers`, {});

        const questionData = {
            index: this.currentQuestionIndex,
            question: question,
            startTime: this.questionStartTime,
            timeLimit: question.timeLimit,
            answers: {}
        };

        await window.sharedStorage.writeData(`games/${this.currentGame.pin}/currentQuestion`, questionData);
        
        await window.sharedStorage.updateData(`games/${this.currentGame.pin}`, {
            currentQuestion: questionData
        });

        this.displayCurrentQuestion(question);
        
        this.speakQuestion(question);
        
        if (typeof playQuestionStartSound === 'function') {
            playQuestionStartSound();
        }
        
        this.startQuestionTimer();

        console.log(`🎯 Question ${this.currentQuestionIndex + 1} started and broadcasted`);
    }

    speakQuestion(question) {
        if (typeof window.ttsEnabled === 'function' && window.ttsEnabled()) {
            if (typeof stopSpeaking === 'function') {
                stopSpeaking();
            }
            
            setTimeout(() => {
                const questionText = `Question ${this.currentQuestionIndex + 1}: ${question.text}`;
                if (typeof speakText === 'function') {
                    speakText(questionText);
                }
            }, 1000);
        }
    }

    displayCurrentQuestion(question) {
        document.getElementById('current-question-display').classList.remove('hidden');
        document.getElementById('number-hunt-display').classList.add('hidden');
        document.getElementById('current-question-text').textContent = question.text;
        document.getElementById('question-timer').textContent = this.formatTime(this.elapsedTime);

        const optionsContainer = document.getElementById('current-options');
        optionsContainer.innerHTML = question.options.map((option, index) => `
            <div class="option">
                <span class="option-letter">${String.fromCharCode(65 + index)}</span>
                <span class="option-text">${option}</span>
            </div>
        `).join('');

        const progressContainer = document.getElementById('answer-progress-container');
        if (progressContainer) {
            progressContainer.innerHTML = '<div id="answer-progress"></div>';
            this.updateAnswerProgress(0, Object.keys(this.players).length);
        }
    }

    startQuestionTimer() {
        if (this.timer) clearInterval(this.timer);
        
        this.timeLeft = this.questions[this.currentQuestionIndex].timeLimit;
        this.elapsedTime = 0;
        this.lastTickTime = 0;
        document.getElementById('question-timer').textContent = this.formatTime(this.elapsedTime);
        
        this.timer = setInterval(() => {
            this.timeLeft--;
            this.elapsedTime += 1000;
            
            const currentTime = Date.now();
            if (currentTime - this.lastTickTime > 800) {
                if (typeof playTimerTickSound === 'function') {
                    playTimerTickSound();
                }
                this.lastTickTime = currentTime;
            }
            
            document.getElementById('question-timer').textContent = this.formatTime(this.elapsedTime);
            
            if (this.timeLeft <= 5 && this.timeLeft > 0) {
                if (typeof playTimerTickSound === 'function') {
                    playTimerTickSound();
                }
                
                if (typeof window.ttsEnabled === 'function' && window.ttsEnabled() && this.timeLeft <= 3) {
                    if (typeof speakText === 'function') {
                        speakText(this.timeLeft.toString());
                    }
                }
            }
            
            if (this.timeLeft <= 0) {
                clearInterval(this.timer);
                if (typeof playTimeUpSound === 'function') {
                    playTimeUpSound();
                }
                this.endQuestion();
            }
        }, 1000);
    }

    async endQuestion() {
        clearInterval(this.timer);
        if (this.autoEndTimer) {
            clearTimeout(this.autoEndTimer);
            this.autoEndTimer = null;
        }
        
        await this.calculateQuestionScores();
        this.displayQuestionResults();
        
        if (typeof playClickSound === 'function') {
            playClickSound();
        }
        
        setTimeout(() => {
            this.nextQuestion();
        }, 1000);
        
        console.log(`⏰ Question ${this.currentQuestionIndex + 1} ended`);
    }

    async calculateQuestionScores() {
        const question = this.questions[this.currentQuestionIndex];
        const answersRef = `games/${this.currentGame.pin}/currentQuestion/answers`;
        const answers = await window.sharedStorage.readData(answersRef) || {};

        const questionResult = {
            questionIndex: this.currentQuestionIndex,
            questionText: question.text,
            correctAnswer: question.correctAnswer,
            correctAnswerText: question.options[question.correctAnswer],
            playerResults: [],
            totalPlayers: Object.keys(this.players).length,
            answeredPlayers: Object.keys(answers).length
        };

        Object.keys(answers).forEach(playerId => {
            const answer = answers[playerId];
            const player = this.players[playerId];
            
            if (player) {
                let points = 0;
                let timeBonus = 0;
                
                const playerAnswer = Number(answer.answer);
                const correctAnswer = Number(question.correctAnswer);
                
                console.log(`🎯 SCORING DEBUG - Player ${player.name}:`);
                console.log(`  - Player answer: ${playerAnswer} (${String.fromCharCode(65 + playerAnswer)})`);
                console.log(`  - Correct answer: ${correctAnswer} (${String.fromCharCode(65 + correctAnswer)})`);
                console.log(`  - Is correct: ${playerAnswer === correctAnswer}`);
                
                if (playerAnswer === correctAnswer) {
                    const responseTime = answer.responseTime || (answer.submitted - this.questionStartTime);
                    const maxBonus = 500;
                    timeBonus = Math.max(0, Math.floor((1 - (responseTime / (question.timeLimit * 1000))) * maxBonus));
                    points = 1000 + timeBonus;
                    
                    player.score = (player.score || 0) + points;
                }
                
                player.lastAnswer = {
                    correct: playerAnswer === correctAnswer,
                    points: points,
                    timeBonus: timeBonus,
                    questionIndex: this.currentQuestionIndex,
                    answerGiven: playerAnswer,
                    timeLeft: answer.timeLeft,
                    responseTime: answer.responseTime || (answer.submitted - this.questionStartTime)
                };

                questionResult.playerResults.push({
                    playerId: playerId,
                    playerName: player.name,
                    answer: answer.answer,
                    correct: playerAnswer === correctAnswer,
                    points: points,
                    timeBonus: timeBonus,
                    timeLeft: answer.timeLeft,
                    responseTime: answer.responseTime || (answer.submitted - this.questionStartTime)
                });
            }
        });

        questionResult.playerResults.sort((a, b) => b.points - a.points);
        this.questionResults.push(questionResult);

        await window.sharedStorage.updateData(`games/${this.currentGame.pin}/players`, this.players);
        
        this.updatePlayersTabLeaderboard();
    }

    displayQuestionResults() {
        const question = this.questions[this.currentQuestionIndex];
        const resultsContainer = document.getElementById('question-results');
        
        const currentQuestionResult = this.questionResults[this.questionResults.length - 1];
        const correctPlayers = currentQuestionResult.playerResults.filter(p => p.correct);
        
        resultsContainer.innerHTML = `
            <div class="question-result">
                <h4>📊 Question ${this.currentQuestionIndex + 1} Results</h4>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin: 15px 0;">
                    <div style="text-align: center; padding: 15px; background: #2a2a2a; border-radius: 8px;">
                        <div style="font-size: 1.8em; color: var(--primary);">${currentQuestionResult.answeredPlayers}</div>
                        <div>Players Answered</div>
                    </div>
                    <div style="text-align: center; padding: 15px; background: #2a2a2a; border-radius: 8px;">
                        <div style="font-size: 1.8em; color: var(--success);">${correctPlayers.length}</div>
                        <div>Correct Answers</div>
                    </div>
                    <div style="text-align: center; padding: 15px; background: #2a2a2a; border-radius: 8px;">
                        <div style="font-size: 1.8em; color: var(--danger);">${currentQuestionResult.answeredPlayers - correctPlayers.length}</div>
                        <div>Incorrect Answers</div>
                    </div>
                    <div style="text-align: center; padding: 15px; background: #2a2a2a; border-radius: 8px;">
                        <div style="font-size: 1.8em; color: var(--warning);">${Math.round((correctPlayers.length / currentQuestionResult.answeredPlayers) * 100) || 0}%</div>
                        <div>Accuracy Rate</div>
                    </div>
                </div>
                
                <p><strong>Question:</strong> ${question.text}</p>
                <p><strong>Correct Answer:</strong> ${String.fromCharCode(65 + question.correctAnswer)}. ${question.options[question.correctAnswer]}</p>
                
                <h5>🏆 Question ${this.currentQuestionIndex + 1} Leaderboard:</h5>
                <div class="leaderboard">
                    ${currentQuestionResult.playerResults.map((player, index) => {
                        let medal = '';
                        if (index === 0 && player.points > 0) medal = '🥇';
                        else if (index === 1 && player.points > 0) medal = '🥈';
                        else if (index === 2 && player.points > 0) medal = '🥉';
                        
                        return `
                            <div class="leaderboard-item ${index < 3 && player.points > 0 ? 'top-three' : ''}">
                                <div style="display: flex; align-items: center; gap: 10px;">
                                    <span class="position">${medal} ${index + 1}</span>
                                    <span>${player.playerName}</span>
                                </div>
                                <div>
                                    ${player.points > 0 ? 
                                        `<span style="color: var(--success)">+${player.points}</span>` : 
                                        `<span style="color: var(--danger)">0</span>`
                                    }
                                    ${player.timeBonus > 0 ? `<small style="color: var(--warning)">(+${player.timeBonus} time bonus)</small>` : ''}
                                    ${player.correct ? '✅' : '❌'}
                                    <br><small>Time: ${this.formatTime(player.responseTime)}</small>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
                
                <h5>📈 Overall Leaderboard After Question ${this.currentQuestionIndex + 1}:</h5>
                ${this.displayOverallLeaderboard()}
            </div>
        `;
        
        this.updateLeaderboard();
    }

    displayOverallLeaderboard() {
        const players = Object.values(this.players).sort((a, b) => (b.score || 0) - (a.score || 0));
        
        if (players.length === 0) {
            return '<p class="no-data">No players yet</p>';
        }

        return players.map((player, index) => {
            let medal = '';
            if (index === 0) medal = '🥇';
            else if (index === 1) medal = '🥈';
            else if (index === 2) medal = '🥉';
            
            const performance = this.getPlayerQuestionPerformance(player.id);
            const performanceText = performance ? ` (${performance.correct}/${performance.total} correct)` : '';
            
            return `
                <div class="leaderboard-item ${index < 3 ? 'top-three' : ''}">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span class="position">${medal} ${index + 1}</span>
                        <span>${player.name}${performanceText}</span>
                    </div>
                    <div style="font-weight: bold;">${player.score || 0} pts</div>
                </div>
            `;
        }).join('');
    }

    updateLeaderboard() {
        const leaderboardContainer = document.getElementById('live-leaderboard');
        let players = [];
        
        if (this.gameMode === 'quiz') {
            players = Object.values(this.players).sort((a, b) => (b.score || 0) - (a.score || 0));
        } else {
            players = Object.values(this.players).sort((a, b) => {
                if (a.numberHuntCompleted && !b.numberHuntCompleted) return -1;
                if (!a.numberHuntCompleted && b.numberHuntCompleted) return 1;
                if (a.numberHuntCompleted && b.numberHuntCompleted) {
                    return a.completionTime - b.completionTime;
                }
                const aProgress = a.numberHuntProgress?.currentNumber || 0;
                const bProgress = b.numberHuntProgress?.currentNumber || 0;
                if (bProgress !== aProgress) return bProgress - aProgress;
                return (b.score || 0) - (a.score || 0);
            });
        }
        
        if (players.length === 0) {
            leaderboardContainer.innerHTML = '<p class="no-data">No players yet</p>';
            return;
        }

        leaderboardContainer.innerHTML = `
            <h4>🏆 Current Overall Leaderboard</h4>
            ${players.map((player, index) => {
                let medal = '';
                if (index === 0) medal = '🥇';
                else if (index === 1) medal = '🥈';
                else if (index === 2) medal = '🥉';
                
                let performanceText = '';
                if (this.gameMode === 'quiz') {
                    const performance = this.getPlayerQuestionPerformance(player.id);
                    performanceText = performance ? `<br><small>${performance.correct}/${performance.total} correct</small>` : '';
                } else {
                    const progress = player.numberHuntProgress?.currentNumber || 0;
                    const numbersFound = Math.min(progress - 1, this.numberHuntMaxNumber);
                    if (player.numberHuntCompleted) {
                        performanceText = `<br><small>✅ COMPLETED in ${this.formatTime(player.completionTime)}</small>`;
                    } else {
                        performanceText = `<br><small>Progress: ${numbersFound}/${this.numberHuntMaxNumber}</small>`;
                    }
                }
                
                return `
                    <div class="leaderboard-item ${index < 3 ? 'top-three' : ''}">
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <span class="position">${medal} ${index + 1}</span>
                            <span>${player.name}${performanceText}</span>
                        </div>
                        <div style="font-weight: bold;">${player.score || 0} pts</div>
                    </div>
                `;
            }).join('')}
            
            ${this.gameMode === 'numberHunt' && players.some(p => p.numberHuntCompleted) ? `
                <div style="margin-top: 15px; padding: 10px; background: var(--success); color: #000; border-radius: 8px; text-align: center;">
                    <strong>🎉 Number Hunt Completed!</strong>
                    <br>
                    <small>Game ending in 1 second...</small>
                </div>
            ` : ''}
        `;
    }

    async endGame() {
        clearInterval(this.timer);
        clearInterval(this.numberHuntTimer);
        if (this.autoEndTimer) {
            clearTimeout(this.autoEndTimer);
            this.autoEndTimer = null;
        }
        
        this.gameState = 'finished';
        
        if (this.gameMode === 'quiz') {
            await window.sharedStorage.updateData(`games/${this.currentGame.pin}/currentQuestion`, null);
            await window.sharedStorage.updateData(`games/${this.currentGame.pin}/currentQuestion/answers`, {});
        }

        if (this.gameMode === 'numberHunt') {
            await this.calculateNumberHuntFinalScores();
        }

        await window.sharedStorage.updateData(`games/${this.currentGame.pin}`, {
            state: 'finished',
            endTime: Date.now(),
            currentQuestion: null,
            finalResults: {
                players: this.players,
                questionResults: this.questionResults,
                finalLeaderboard: Object.values(this.players).sort((a, b) => (b.score || 0) - (a.score || 0)),
                gameDuration: Math.round((Date.now() - this.currentGame.startTime) / 1000),
                gameMode: this.gameMode
            }
        });

        document.getElementById('next-btn').classList.add('hidden');
        document.getElementById('end-btn').classList.add('hidden');
        
        try {
            await window.sharedStorage.updateData(`games/${this.currentGame.pin}/stopSignal`, { stopped: true, ts: Date.now() });
            console.log('⛳ Admin: stopSignal sent to all players');
        } catch(err) {
            console.error('❌ Failed to set stopSignal', err);
        }
        
        this.showFinalResults();
        
        if (typeof window.ttsEnabled === 'function' && window.ttsEnabled()) {
            setTimeout(() => {
                speakText("Game completed! Thank you for playing.");
            }, 1000);
        }
        
        alert('🏆 Game Ended! Final results are available.');
        console.log('🏁 Game ended');
    }

    async calculateNumberHuntFinalScores() {
        const players = Object.values(this.players);
        
        players.forEach(player => {
            const progress = player.numberHuntProgress?.currentNumber || 0;
            let score = Math.min(progress - 1, this.numberHuntMaxNumber) * 10;
            
            if (player.numberHuntCompleted && player.completionTime) {
                const completionTime = player.completionTime;
                const timeBonus = Math.max(0, 1000 - Math.floor(completionTime / 100));
                score += timeBonus;
            }
            
            player.score = score;
        });
        
        await window.sharedStorage.updateData(`games/${this.currentGame.pin}/players`, this.players);
    }

    showFinalResults() {
        const players = Object.values(this.players).sort((a, b) => (b.score || 0) - (a.score || 0));
        const resultsContainer = document.getElementById('live-leaderboard');
        
        const totalPossiblePoints = this.gameMode === 'quiz' ? this.questions.length * 2000 : this.numberHuntMaxNumber * 10 + 1000;
        const averageScore = players.length > 0 ? Math.round(players.reduce((sum, p) => sum + (p.score || 0), 0) / players.length) : 0;
        
        resultsContainer.innerHTML = `
            <h3>🏆 FINAL RESULTS - ${this.gameMode === 'quiz' ? '🧠 Quiz Game' : '🔢 Number Hunt'}</h3>
            
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin: 20px 0;">
                <div style="text-align: center; padding: 20px; background: #2a2a2a; border-radius: 10px; border: 2px solid var(--primary);">
                    <div style="font-size: 2.5em; color: var(--primary);">
                        ${this.gameMode === 'quiz' ? this.questions.length : this.numberHuntMaxNumber}
                    </div>
                    <div>${this.gameMode === 'quiz' ? 'Total Questions' : 'Numbers to Find'}</div>
                </div>
                <div style="text-align: center; padding: 20px; background: #2a2a2a; border-radius: 10px; border: 2px solid var(--success);">
                    <div style="font-size: 2.5em; color: var(--success);">${players.length}</div>
                    <div>Total Players</div>
                </div>
                <div style="text-align: center; padding: 20px; background: #2a2a2a; border-radius: 10px; border: 2px solid var(--info);">
                    <div style="font-size: 2.5em; color: var(--info);">${averageScore}</div>
                    <div>Average Score</div>
                </div>
                <div style="text-align: center; padding: 20px; background: #2a2a2a; border-radius: 10px; border: 2px solid var(--warning);">
                    <div style="font-size: 2.5em; color: var(--warning);">${Math.round((Date.now() - this.currentGame.startTime) / 1000)}s</div>
                    <div>Game Duration</div>
                </div>
            </div>
            
            <div class="final-results">
                ${players.map((player, index) => {
                    let medal = '';
                    if (index === 0) medal = '🥇';
                    else if (index === 1) medal = '🥈';
                    else if (index === 2) medal = '🥉';
                    
                    let performanceText = '';
                    if (this.gameMode === 'quiz') {
                        const performance = this.getPlayerQuestionPerformance(player.id);
                        performanceText = performance ? ` (${performance.correct}/${performance.total} correct)` : '';
                    } else {
                        const progress = player.numberHuntProgress?.currentNumber || 0;
                        const numbersFound = Math.min(progress - 1, this.numberHuntMaxNumber);
                        performanceText = ` (${numbersFound}/${this.numberHuntMaxNumber} numbers)`;
                        if (player.numberHuntCompleted) {
                            performanceText += ` - Completed in ${this.formatTime(player.completionTime)}`;
                        }
                    }
                    
                    const percentage = totalPossiblePoints > 0 ? Math.round((player.score / totalPossiblePoints) * 100) : 0;
                    
                    return `
                        <div class="leaderboard-item ${index < 3 ? 'top-three' : ''}" style="margin: 10px 0; padding: 20px;">
                            <div style="display: flex; align-items: center; gap: 15px;">
                                <span class="position" style="font-size: 1.5em;">${medal} ${index + 1}</span>
                                <div style="flex: 1;">
                                    <div style="font-size: 1.2em; font-weight: bold;">${player.name}</div>
                                    <div style="color: var(--text-secondary);">
                                        ${player.score || 0} points${performanceText}
                                        <div style="margin-top: 5px;">
                                            <div class="progress-bar">
                                                <div class="progress-fill" style="width: ${percentage}%; background: var(--primary);"></div>
                                            </div>
                                            <small>${percentage}% of possible points</small>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
            
            ${this.gameMode === 'quiz' ? `
                <div style="margin-top: 30px;">
                    <h4>📊 Question-by-Question Results</h4>
                    ${this.questionResults.map((result, qIndex) => {
                        const correctPercentage = result.answeredPlayers > 0 ? Math.round((result.playerResults.filter(p => p.correct).length / result.answeredPlayers) * 100) : 0;
                        return `
                            <details style="margin: 10px 0; background: #2a2a2a; padding: 15px; border-radius: 8px;">
                                <summary style="font-weight: bold; cursor: pointer;">
                                    Question ${qIndex + 1}: ${result.questionText}
                                    <span style="float: right; color: var(--${correctPercentage >= 70 ? 'success' : correctPercentage >= 40 ? 'warning' : 'danger'});">
                                        ${correctPercentage}% correct
                                    </span>
                                </summary>
                                <div style="margin-top: 10px;">
                                    <p><strong>Correct Answer:</strong> ${String.fromCharCode(65 + result.correctAnswer)}. ${result.correctAnswerText}</p>
                                    <p><strong>Players Correct:</strong> ${result.playerResults.filter(p => p.correct).length} / ${result.answeredPlayers}</p>
                                </div>
                            </details>
                        `;
                    }).join('')}
                </div>
            ` : ''}
        `;
    }

    async loadExistingGame() {
        try {
            const games = await window.sharedStorage.readData('games');
            if (games) {
                const gamePins = Object.keys(games);
                if (gamePins.length > 0) {
                    const latestGamePin = gamePins[0];
                    this.currentGame = games[latestGamePin];
                    this.questions = this.currentGame.questions || [];
                    this.players = this.currentGame.players || {};
                    this.gameMode = this.currentGame.gameMode || 'quiz';
                    this.numberHuntMaxNumber = this.currentGame.numberHuntMaxNumber || 50;
                    
                    document.getElementById('current-game-pin').textContent = latestGamePin;
                    document.getElementById('share-pin-input').value = latestGamePin;
                    document.getElementById('game-info').innerHTML = `
                        <p><strong>Game:</strong> ${this.currentGame.name}</p>
                        <p><strong>Mode:</strong> ${this.gameMode === 'quiz' ? '🧠 Quiz Game' : '🔢 Number Hunt'}</p>
                        <p><strong>Status:</strong> <span class="status-${this.currentGame.state}">${this.currentGame.state}</span></p>
                    `;
                    
                    selectGameMode(this.gameMode);
                    
                    this.updateQuestionsDisplay();
                    this.updatePlayersDisplay();
                    this.updateLeaderboard();
                    this.updatePlayersTabLeaderboard();
                    
                    console.log('✅ Loaded existing game:', latestGamePin, 'Mode:', this.gameMode);
                }
            }
        } catch (error) {
            console.error('❌ Error loading existing game:', error);
        }
    }

    updateAnswerStats(answers) {
        const question = this.questions[this.currentQuestionIndex];
        if (!question) return;

        const answerCounts = {0: 0, 1: 0, 2: 0, 3: 0};
        Object.values(answers).forEach(answer => {
            if (answer.answer >= 0 && answer.answer <= 3) {
                answerCounts[answer.answer]++;
            }
        });

        console.log('📊 Answer stats:', answerCounts);
    }
}

function switchTab(tabName, event) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    document.getElementById(tabName).classList.add('active');
}

let admin;

function initAdmin() {
    admin = new GameAdmin();
    console.log('✅ Admin system initialized');
    
    window.createNewGame = () => admin.createNewGame();
    window.addQuestion = () => admin.addQuestion();
    window.startGame = () => admin.startGame();
    window.nextQuestion = () => admin.nextQuestion();
    window.endGame = () => admin.endGame();
    window.switchTab = switchTab;
}

document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 DOM loaded, starting admin in 3 seconds...');
    setTimeout(initAdmin, 3000);
});