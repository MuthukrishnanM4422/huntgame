// player.js - FIXED NUMBER HUNT WITH PROPER COMPLETION AND DISPLAY
class GamePlayer {
    constructor() {
        this.playerId = null;
        this.playerName = null;
        this.gamePin = null;
        this.currentGame = null;
        this.score = 0;
        this.currentQuestion = null;
        this.selectedAnswer = null;
        this.gameState = 'joining';
        this.currentTimer = null;
        this.answerSubmitted = false;
        this.timeLeft = 0;
        this.playerPerformance = { correct: 0, total: 0 };
        this.questionHistory = [];
        this.gameEnded = false;
        this.questionStartTime = null;
        this.elapsedTime = 0;
        this.gameMode = 'quiz';
        this.numberHuntProgress = { currentNumber: 1 };
        this.numberHuntNumbers = [];
        this.numberHuntStartTime = null;
        this.numberHuntTimer = null;
        this.completionTime = null;
        
        this.init();
    }

    async init() {
        console.log('🎯 Initializing Player...');
        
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
            return;
        }
        
        try {
            await window.sharedStorage.waitForInitialization();
            console.log('✅ Firebase ready, setting up player...');
        } catch (error) {
            console.error('❌ Error waiting for Firebase:', error);
        }
        
        this.setupEventListeners();
        this.checkUrlParams();
        console.log('✅ Player system fully initialized');
    }

    setupEventListeners() {
        document.getElementById('player-name')?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.joinGame();
        });
        document.getElementById('game-pin')?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.joinGame();
        });
    }

    checkUrlParams() {
        const urlParams = new URLSearchParams(window.location.search);
        const pin = urlParams.get('pin');
        const name = urlParams.get('name');
        
        if (pin) {
            document.getElementById('game-pin').value = pin;
        }
        if (name) {
            document.getElementById('player-name').value = name;
        }
        
        if (pin && name) {
            setTimeout(() => this.joinGame(), 1000);
        }
    }

    async joinGame() {
        this.gamePin = document.getElementById('game-pin').value.trim();
        this.playerName = document.getElementById('player-name').value.trim();

        if (!this.gamePin || this.gamePin.length !== 6) {
            alert('Please enter a valid 6-digit game PIN');
            return;
        }

        if (!this.playerName) {
            alert('Please enter your name');
            return;
        }

        this.playerId = window.sharedStorage.generatePlayerId();

        try {
            this.currentGame = await window.sharedStorage.readData(`games/${this.gamePin}`);
            
            if (!this.currentGame) {
                alert('Game not found. Please check the PIN.');
                return;
            }

            if (this.currentGame.state === 'finished') {
                alert('This game has already ended.');
                return;
            }

            const existingPlayers = Object.values(this.currentGame.players || {});
            const nameExists = existingPlayers.some(player => 
                player.name.toLowerCase() === this.playerName.toLowerCase()
            );
            
            if (nameExists) {
                alert('This name is already taken in this game. Please choose a different name.');
                return;
            }

            const playerData = {
                id: this.playerId,
                name: this.playerName,
                joined: Date.now(),
                score: 0,
                status: 'waiting',
                lastActive: Date.now(),
                numberHuntProgress: { currentNumber: 1 },
                numberHuntCompleted: false
            };

            await window.sharedStorage.updateData(`games/${this.gamePin}/players/${this.playerId}`, playerData);

            this.showScreen('waiting-screen');
            document.getElementById('player-display-name').textContent = this.playerName;
            document.getElementById('display-game-pin').textContent = this.gamePin;

            this.startGameListening();

            console.log(`🎯 Player ${this.playerName} joined game ${this.gamePin}`);

        } catch (error) {
            console.error('❌ Failed to join game:', error);
            alert('Failed to join game. Please check your connection and try again.');
        }
    }

    startGameListening() {
        console.log('👂 Starting game state monitoring...');
        
        window.sharedStorage.listenToData(`games/${this.gamePin}`, (game) => {
            console.log('🔄 FULL GAME UPDATE RECEIVED:', game);
            
            if (!game) {
                console.log('❌ Game not found, might have been deleted');
                this.showScreen('join-screen');
                alert('Game not found. It might have been deleted by the host.');
                return;
            }
            
            this.currentGame = game;
            this.gameMode = game.gameMode || 'quiz';
            
            document.getElementById('game-mode-display').textContent = 
                this.gameMode === 'quiz' ? '🧠 Quiz Game' : '🔢 Number Hunt';
            
            console.log('🎮 Updating game state to:', game.state);
            this.handleGameStateChange(game.state);
            this.updatePlayersList(game.players);
            this.updateAllLeaderboards();
            
            if (game.finalResults && game.finalResults.questionResults) {
                this.questionHistory = game.finalResults.questionResults;
            }
            
            if (game.state === 'playing' && game.currentQuestion && this.gameMode === 'quiz') {
                console.log('📥 Current question found in main game data');
                this.showQuestion(game.currentQuestion);
            } else if (game.state === 'playing' && !game.currentQuestion && this.gameMode === 'quiz') {
                this.clearQuestionDisplay();
            }
            
            if (this.gameMode === 'numberHunt' && game.numberHuntCompleted) {
                this.showCompletionAnnouncement();
            }
        });

        window.sharedStorage.listenToData(`games/${this.gamePin}/currentQuestion`, (questionData) => {
            console.log('❓ DIRECT CURRENT QUESTION UPDATE:', questionData);
            
            if (questionData && this.gameState === 'playing' && this.gameMode === 'quiz') {
                console.log('🎯 New question via direct listener');
                this.showQuestion(questionData);
            } else if (!questionData && this.gameState === 'playing' && this.gameMode === 'quiz') {
                console.log('📭 Current question cleared via direct listener');
                this.clearQuestionDisplay();
            }
        });

        window.sharedStorage.listenToData(`games/${this.gamePin}/numberHunt/progress`, (progress) => {
            if (progress && this.gameState === 'playing' && this.gameMode === 'numberHunt') {
                console.log('🔢 Number Hunt progress update:', progress);
                this.updateNumberHuntProgress(progress);
            }
        });

        window.sharedStorage.listenToData(`games/${this.gamePin}/stopSignal`, (signal) => {
            try {
                console.log('🛑 Player: stopSignal received', signal);
                if (signal && signal.stopped) {
                    if (this.currentTimer) { 
                        clearInterval(this.currentTimer); 
                        this.currentTimer = null; 
                    }
                    if (this.numberHuntTimer) {
                        clearInterval(this.numberHuntTimer);
                        this.numberHuntTimer = null;
                    }
                    this.answerSubmitted = true;
                    this.selectedAnswer = null;
                    this.gameEnded = true;
                    this.clearQuestionDisplay();
                    
                    if (this.currentGame && this.currentGame.finalResults) {
                        this.showScreen('results-screen');
                        this.showFinalResults();
                    } else {
                        this.showScreen('waiting-screen');
                    }
                    console.log('🛑 Game stopped by admin');
                }
            } catch (err) { 
                console.error('Error handling stopSignal', err); 
            }
        });

        window.sharedStorage.listenToData(`games/${this.gamePin}/currentQuestion/answers`, (answers) => {
            if (answers && this.gameState === 'playing' && this.gameMode === 'quiz') {
                this.updateAnswerProgress(answers);
            }
        });
    }

    showCompletionAnnouncement() {
        const completedPlayers = Object.values(this.currentGame.players || {}).filter(p => p.numberHuntCompleted);
        if (completedPlayers.length > 0) {
            const fastestPlayer = completedPlayers.sort((a, b) => a.completionTime - b.completionTime)[0];
            
            this.updateGameLeaderboard();
            
            if (this.gameState === 'playing' && this.gameMode === 'numberHunt') {
                const announcement = document.getElementById('completion-announcement');
                if (!announcement) {
                    const announcementDiv = document.createElement('div');
                    announcementDiv.id = 'completion-announcement';
                    announcementDiv.style.cssText = 'position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: var(--success); color: #000; padding: 20px; border-radius: 10px; z-index: 1000; text-align: center; font-weight: bold; border: 3px solid var(--secondary);';
                    announcementDiv.innerHTML = `
                        <h3>🎉 Number Hunt Completed!</h3>
                        <p>${fastestPlayer.name} finished first in ${this.formatTime(fastestPlayer.completionTime)}</p>
                        <p>Game ending in 1 second...</p>
                    `;
                    document.body.appendChild(announcementDiv);
                    
                    setTimeout(() => {
                        announcementDiv.remove();
                    }, 2000);
                }
            }
        }
    }

    handleGameStateChange(state) {
        console.log('🎮 Game state changing to:', state);
        
        if (this.gameState === state && state !== 'finished') {
            return;
        }
        
        this.gameState = state;
        
        switch (state) {
            case 'waiting':
                this.showScreen('waiting-screen');
                this.gameEnded = false;
                break;
            case 'playing':
                if (this.gameMode === 'quiz') {
                    this.showScreen('quiz-game-screen');
                } else {
                    this.showScreen('number-hunt-screen');
                    this.initializeNumberHunt();
                }
                if (this.currentTimer) clearInterval(this.currentTimer);
                
                if (this.currentGame?.currentQuestion && this.gameMode === 'quiz') {
                    console.log('🚨 Immediate question check from current game');
                    this.showQuestion(this.currentGame.currentQuestion);
                }
                break;
            case 'finished':
                if (!this.gameEnded) { 
                    if (this.currentTimer) { 
                        clearInterval(this.currentTimer); 
                        this.currentTimer = null; 
                    }
                    if (this.numberHuntTimer) {
                        clearInterval(this.numberHuntTimer);
                        this.numberHuntTimer = null;
                    }
                    this.gameEnded = true;
                    this.showScreen('results-screen');
                    this.showFinalResults();
                    console.log('🏁 Game finished properly');
                }
                break;
            default:
                console.log('❓ Unknown game state:', state);
        }
    }

    // FIXED: Initialize Number Hunt with proper setup
    initializeNumberHunt() {
        console.log('🔢 Initializing Number Hunt...');
        
        const maxNumber = this.currentGame.numberHuntMaxNumber || 50;
        document.getElementById('max-number').textContent = maxNumber;
        
        // Reset progress
        this.numberHuntProgress = { currentNumber: 1 };
        this.numberHuntStartTime = Date.now();
        this.completionTime = null;
        
        this.createNumberGrid();
        this.startNumberHuntTimer();
        this.updateNumberHuntProgressDisplay();
        
        console.log('🔢 Number Hunt initialized');
    }

    generateShuffledNumbers(maxNumber) {
        const numbers = Array.from({length: maxNumber}, (_, i) => i + 1);
        
        for (let i = numbers.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
        }
        
        return numbers;
    }

    // FIXED: Create number grid with proper current number highlighting
    createNumberGrid() {
        const gridContainer = document.getElementById('number-grid');
        const maxNumber = this.currentGame.numberHuntMaxNumber || 50;
        
        // Generate numbers if not already done
        if (this.numberHuntNumbers.length === 0) {
            this.numberHuntNumbers = this.generateShuffledNumbers(maxNumber);
        }
        
        gridContainer.innerHTML = this.numberHuntNumbers.map(number => {
            const isFound = number < this.numberHuntProgress.currentNumber;
            const isCurrent = number === this.numberHuntProgress.currentNumber;
            
            let cellClass = 'number-cell';
            if (isFound) cellClass += ' found';
            if (isCurrent) cellClass += ' current';
            
            return `
                <div class="${cellClass}" 
                     onclick="player.handleNumberClick(${number})"
                     data-number="${number}">
                    ${number}
                </div>
            `;
        }).join('');
        
        console.log('🔢 Number grid created, current number:', this.numberHuntProgress.currentNumber);
    }

    // FIXED: Handle number click with proper validation
    async handleNumberClick(clickedNumber) {
        if (this.gameMode !== 'numberHunt' || this.gameState !== 'playing') return;
        
        const expectedNumber = this.numberHuntProgress.currentNumber;
        
        console.log(`🔢 Number clicked: ${clickedNumber}, expected: ${expectedNumber}`);
        
        if (clickedNumber === expectedNumber) {
            // Correct number clicked
            this.numberHuntProgress.currentNumber++;
            
            // Update the clicked number cell
            const numberCell = document.querySelector(`.number-cell[data-number="${clickedNumber}"]`);
            if (numberCell) {
                numberCell.classList.add('found');
                numberCell.classList.remove('current');
                numberCell.style.pointerEvents = 'none';
            }
            
            const maxNumber = this.currentGame.numberHuntMaxNumber || 50;
            
            // Check if completed
            if (this.numberHuntProgress.currentNumber > maxNumber) {
                console.log('🎉 Number Hunt completed!');
                this.completionTime = Date.now() - this.numberHuntStartTime;
                
                // Stop the timer
                if (this.numberHuntTimer) {
                    clearInterval(this.numberHuntTimer);
                    this.numberHuntTimer = null;
                }
                
                this.updateNumberHuntProgressDisplay();
                
                // Update server with completion
                await this.updateNumberHuntProgressToServer(true);
                
                this.showCompletionMessage();
                
            } else {
                // Update current number highlight
                const nextNumberCell = document.querySelector(`.number-cell[data-number="${this.numberHuntProgress.currentNumber}"]`);
                if (nextNumberCell) {
                    nextNumberCell.classList.add('current');
                }
                
                this.updateNumberHuntProgressDisplay();
                await this.updateNumberHuntProgressToServer(false);
            }
            
        } else {
            // Wrong number clicked - show visual feedback
            const numberCell = document.querySelector(`.number-cell[data-number="${clickedNumber}"]`);
            if (numberCell) {
                numberCell.classList.add('wrong');
                setTimeout(() => {
                    numberCell.classList.remove('wrong');
                }, 500);
            }
        }
    }

    showCompletionMessage() {
        const message = `🎉 Completed! Time: ${this.formatTime(this.completionTime)}`;
        
        const infoElement = document.querySelector('.number-hunt-info');
        if (infoElement) {
            const completionElement = document.createElement('div');
            completionElement.style.cssText = 'background: var(--success); color: #000; padding: 10px; border-radius: 8px; margin-top: 10px; font-weight: bold; text-align: center;';
            completionElement.textContent = message;
            infoElement.appendChild(completionElement);
        }
        
        console.log(message);
    }

    // FIXED: Update progress to server with proper data structure
    async updateNumberHuntProgressToServer(isCompleted = false) {
        try {
            const progressData = {
                currentNumber: this.numberHuntProgress.currentNumber,
                lastUpdated: Date.now(),
                playerId: this.playerId,
                playerName: this.playerName
            };
            
            if (isCompleted && this.completionTime) {
                progressData.completed = true;
                progressData.completionTime = this.completionTime;
                
                // Update player completion status
                await window.sharedStorage.updateData(
                    `games/${this.gamePin}/players/${this.playerId}`,
                    {
                        numberHuntCompleted: true,
                        completionTime: this.completionTime,
                        numberHuntProgress: progressData
                    }
                );
            }
            
            // Update progress data
            await window.sharedStorage.updateData(
                `games/${this.gamePin}/numberHunt/progress/${this.playerId}`, 
                progressData
            );
            
            console.log(`📤 Progress updated to server: ${this.numberHuntProgress.currentNumber}, completed: ${isCompleted}`);
        } catch (error) {
            console.error('❌ Failed to update Number Hunt progress:', error);
        }
    }

    updateNumberHuntProgress(progress) {
        const playerProgress = progress[this.playerId];
        if (playerProgress && playerProgress.currentNumber > this.numberHuntProgress.currentNumber) {
            this.numberHuntProgress.currentNumber = playerProgress.currentNumber;
            this.updateNumberHuntProgressDisplay();
            this.createNumberGrid(); // Recreate grid to update visuals
        }
    }

    // FIXED: Update progress display with proper calculation
    updateNumberHuntProgressDisplay() {
        const maxNumber = this.currentGame.numberHuntMaxNumber || 50;
        const currentNumber = this.numberHuntProgress.currentNumber;
        
        // Calculate numbers found (currentNumber - 1 because we start from 1)
        const numbersFound = Math.min(currentNumber - 1, maxNumber);
        const progressPercentage = (numbersFound / maxNumber) * 100;
        
        document.getElementById('number-hunt-progress').textContent = 
            `${numbersFound}/${maxNumber}`;
        document.getElementById('number-hunt-progress-bar').style.width = `${progressPercentage}%`;
        
        // Update the progress label
        const progressLabel = document.querySelector('.number-hunt-info p');
        if (progressLabel) {
            if (currentNumber > maxNumber) {
                progressLabel.innerHTML = `<strong>✅ Completed! Waiting for results...</strong>`;
            } else {
                progressLabel.innerHTML = `Find and click numbers from <strong>1</strong> to <strong>${maxNumber}</strong> in order!`;
            }
        }
        
        console.log(`📊 Progress updated: ${numbersFound}/${maxNumber} (${progressPercentage}%)`);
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

    updatePlayersList(players) {
        const container = document.getElementById('lobby-players');
        if (!container) return;
        
        const playerList = Object.values(players || {});
        
        if (playerList.length === 0) {
            container.innerHTML = '<p class="no-data">No players yet</p>';
            return;
        }

        container.innerHTML = `
            <div class="player-count">👥 ${playerList.length} Player${playerList.length !== 1 ? 's' : ''} Joined</div>
            ${playerList.map(player => `
                <div class="player-card ${player.id === this.playerId ? 'you' : ''}">
                    <div class="player-name">${player.name} ${player.id === this.playerId ? '(You)' : ''}</div>
                    <div class="player-score">Score: ${player.score || 0}</div>
                    ${this.gameMode === 'quiz' && player.lastAnswer ? `
                        <div class="last-answer">
                            <small>Last: ${player.lastAnswer.correct ? '✅' : '❌'} (${player.lastAnswer.points} pts in ${this.formatTime(player.lastAnswer.responseTime)})</small>
                        </div>
                    ` : ''}
                    ${this.gameMode === 'numberHunt' && player.numberHuntProgress ? `
                        <div class="last-answer">
                            <small>Progress: ${Math.min(player.numberHuntProgress.currentNumber - 1, this.currentGame.numberHuntMaxNumber || 50)}/${this.currentGame.numberHuntMaxNumber || 50}</small>
                            ${player.numberHuntCompleted ? `<br><small style="color: var(--success);">✅ COMPLETED</small>` : ''}
                        </div>
                    ` : ''}
                </div>
            `).join('')}
        `;
    }

    formatTime(milliseconds) {
        return (milliseconds / 1000).toFixed(2) + 's';
    }

    showQuestion(questionData) {
        console.log('🎯 SHOW QUESTION CALLED WITH:', questionData);
        
        if (!questionData) {
            console.log('❌ No question data provided');
            this.clearQuestionDisplay();
            return;
        }
        
        const question = questionData.question || questionData;
        
        if (!question || !question.text) {
            console.log('❌ Invalid question structure:', question);
            this.clearQuestionDisplay();
            return;
        }
        
        this.questionStartTime = questionData.startTime || Date.now();
        this.elapsedTime = 0;
        
        const isSameQuestion = this.currentQuestion && 
                              this.currentQuestion.text === question.text &&
                              JSON.stringify(this.currentQuestion.options) === JSON.stringify(question.options);
        
        console.log('🔄 Same question check:', {
            currentText: this.currentQuestion?.text,
            newText: question.text,
            isSameQuestion: isSameQuestion,
            answerSubmitted: this.answerSubmitted
        });
        
        if (isSameQuestion && this.answerSubmitted) {
            console.log('🔄 Same question, answer already submitted - skipping display');
            this.updateQuestionDisplay(question, questionData);
            return;
        }
        
        console.log('🎯 Displaying NEW question:', question.text);
        
        this.currentQuestion = question;
        
        if (!isSameQuestion) {
            this.selectedAnswer = null;
            this.answerSubmitted = false;
        }
        
        this.updateQuestionDisplay(question, questionData);
    }

    updateQuestionDisplay(question, questionData) {
        const questionNumber = (questionData.index + 1) || 1;
        document.getElementById('q-number').textContent = questionNumber;
        document.getElementById('game-question-text').textContent = question.text;
        
        const optionsContainer = document.getElementById('game-options');
        const options = question.options || [];
        
        if (options.length === 0) {
            console.log('❌ No options available for question');
            optionsContainer.innerHTML = '<p class="no-data">No options available</p>';
            return;
        }
        
        console.log('🎯 Creating options:', options);
        
        optionsContainer.innerHTML = options.map((option, index) => `
            <div class="option" onclick="player.handleOptionClick(${index})" data-option="${index}">
                <span class="option-letter">${String.fromCharCode(65 + index)}</span>
                <span class="option-text">${option}</span>
            </div>
        `).join('');
        
        const timeLimit = questionData.timeLimit || question.timeLimit || 20;
        this.startQuestionTimer(timeLimit);
        
        document.getElementById('answer-feedback').classList.add('hidden');
        
        document.querySelectorAll('.option').forEach(option => {
            option.style.pointerEvents = this.answerSubmitted ? 'none' : 'auto';
            option.classList.remove('selected', 'correct', 'incorrect');
        });
        
        if (this.selectedAnswer !== null && this.selectedAnswer !== undefined) {
            const selectedOption = document.querySelector(`.option[data-option="${this.selectedAnswer}"]`);
            if (selectedOption) {
                selectedOption.classList.add('selected');
                console.log(`✅ Restored selected option: ${this.selectedAnswer}`);
            }
        }
        
        this.updateAnswerProgress({});
        
        console.log('✅ QUESTION DISPLAYED SUCCESSFULLY');
    }

    handleOptionClick(answerIndex) {
        console.log(`🖱️ Option clicked: ${answerIndex} (${String.fromCharCode(65 + answerIndex)})`);
        this.selectAnswer(answerIndex);
    }

    clearQuestionDisplay() {
        console.log('🧹 Clearing question display');
        document.getElementById('game-question-text').textContent = 'Waiting for next question...';
        document.getElementById('game-options').innerHTML = '';
        document.getElementById('answer-feedback').classList.add('hidden');
        document.getElementById('game-timer').textContent = '00.00s';
        if (this.currentTimer) { 
            clearInterval(this.currentTimer); 
            this.currentTimer = null; 
        }
    }

    startQuestionTimer(timeLimit) {
        let timeLeft = timeLimit;
        this.elapsedTime = 0;
        document.getElementById('game-timer').textContent = this.formatTime(this.elapsedTime);
        
        if (this.currentTimer) clearInterval(this.currentTimer);
        
        this.currentTimer = setInterval(() => {
            timeLeft--;
            this.elapsedTime += 1000;
            
            document.getElementById('game-timer').textContent = this.formatTime(this.elapsedTime);
            
            if (timeLeft <= 0) {
                clearInterval(this.currentTimer);
                if (!this.answerSubmitted) {
                    console.log('⏰ Time up! Auto-submitting...');
                    this.submitAnswer();
                }
            }
        }, 1000);
    }

    selectAnswer(answerIndex) {
        if (this.answerSubmitted) {
            console.log('⚠️ Answer already submitted, ignoring click');
            return;
        }
        
        console.log(`🎯 Player selected answer: ${answerIndex} (${String.fromCharCode(65 + answerIndex)})`);
        
        this.selectedAnswer = answerIndex;
        
        document.querySelectorAll('.option').forEach(option => {
            option.classList.remove('selected');
        });
        
        const selectedOption = document.querySelector(`.option[data-option="${answerIndex}"]`);
        if (selectedOption) {
            selectedOption.classList.add('selected');
            console.log(`✅ Option ${answerIndex} marked as selected`);
        } else {
            console.error(`❌ Could not find option with data-option="${answerIndex}"`);
        }
        
        setTimeout(() => this.submitAnswer(), 500);
    }

    async submitAnswer() {
        if (this.answerSubmitted) {
            console.log('⚠️ Answer already submitted, ignoring');
            return;
        }

        if (this.selectedAnswer === null || this.selectedAnswer === undefined) {
            console.log('⚠️ No answer selected, cannot submit');
            return;
        }

        const submittedAnswer = this.selectedAnswer;
        const timeLeft = parseInt(document.getElementById('game-timer').textContent);
        const responseTime = Date.now() - this.questionStartTime;
        
        console.log(`📤 Submitting answer: ${submittedAnswer} (${String.fromCharCode(65 + submittedAnswer)}) with ${timeLeft}s left, response time: ${responseTime}ms`);
        
        this.answerSubmitted = true;
        
        if (this.currentTimer) clearInterval(this.currentTimer);

        const answerData = {
            playerId: this.playerId,
            playerName: this.playerName,
            answer: Number(submittedAnswer),
            timeLeft: timeLeft,
            submitted: Date.now(),
            responseTime: responseTime
        };

        try {
            document.querySelectorAll('.option').forEach(option => {
                option.style.pointerEvents = 'none';
            });
            
            await window.sharedStorage.updateData(`games/${this.gamePin}/currentQuestion/answers/${this.playerId}`, answerData);
            console.log('✅ Answer submitted to Firebase');
            
            this.showAnswerFeedback(submittedAnswer);
            
        } catch (error) {
            console.error('❌ Failed to submit answer:', error);
            this.answerSubmitted = false;
            document.querySelectorAll('.option').forEach(option => {
                option.style.pointerEvents = 'auto';
            });
        }
    }

    showAnswerFeedback(submittedAnswer = null) {
        const feedbackContainer = document.getElementById('answer-feedback');
        
        const playerAnswer = submittedAnswer !== null ? submittedAnswer : this.selectedAnswer;
        const correctAnswer = this.currentQuestion?.correctAnswer;
        
        console.log('🎯 FEEDBACK DEBUG:', {
            submittedAnswerParam: submittedAnswer,
            selectedAnswerState: this.selectedAnswer,
            playerAnswerUsed: playerAnswer,
            correctAnswer: correctAnswer,
            currentQuestion: this.currentQuestion
        });
        
        if (playerAnswer === null || playerAnswer === undefined) {
            console.error('❌ Cannot show feedback: no answer available');
            feedbackContainer.innerHTML = `
                <div class="feedback-incorrect">
                    <h3>❌ Submission Error</h3>
                    <p>Your answer was submitted but there was an error displaying feedback.</p>
                </div>
            `;
            feedbackContainer.classList.remove('hidden');
            return;
        }
        
        const isCorrect = playerAnswer === correctAnswer;
        const responseTime = Date.now() - this.questionStartTime;
        
        console.log('🎯 ANSWER VALIDATION:');
        console.log('  - Player answer:', playerAnswer, `(${String.fromCharCode(65 + playerAnswer)})`);
        console.log('  - Correct answer:', correctAnswer, `(${String.fromCharCode(65 + correctAnswer)})`);
        console.log('  - Is correct:', isCorrect);
        console.log('  - Response time:', responseTime, 'ms');
        
        feedbackContainer.innerHTML = `
            <div class="${isCorrect ? 'feedback-correct' : 'feedback-incorrect'}">
                <h3>${isCorrect ? '✅ Correct!' : '❌ Incorrect'}</h3>
                <p>${isCorrect ? 
                    `Great job! You answered in ${this.formatTime(responseTime)}` : 
                    `Correct answer was: ${String.fromCharCode(65 + correctAnswer)}. ${this.currentQuestion.options[correctAnswer]}`
                }</p>
                <p><small>Waiting for other players to answer...</small></p>
            </div>
        `;
        
        feedbackContainer.classList.remove('hidden');
        
        document.querySelectorAll('.option').forEach(option => {
            const optionNum = parseInt(option.getAttribute('data-option'));
            option.classList.remove('correct', 'incorrect');
            
            if (optionNum === correctAnswer) {
                option.classList.add('correct');
                console.log(`✅ Marking option ${optionNum} as correct`);
            } else if (optionNum === playerAnswer && !isCorrect) {
                option.classList.add('incorrect');
                console.log(`❌ Marking option ${optionNum} as incorrect`);
            }
        });

        if (isCorrect) {
            this.playerPerformance.correct++;
        }
        this.playerPerformance.total++;
    }

    updateAnswerProgress(answers) {
        const progressContainer = document.getElementById('answer-progress');
        if (!progressContainer) return;
        
        const totalPlayers = Object.keys(this.currentGame?.players || {}).length;
        const answeredPlayers = Object.keys(answers).length;
        const percentage = totalPlayers > 0 ? Math.round((answeredPlayers / totalPlayers) * 100) : 0;
        
        progressContainer.innerHTML = `
            <div style="margin: 15px 0; padding: 10px; background: #2a2a2a; border-radius: 8px;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 5px; font-size: 0.9em;">
                    <span>📊 Players Answered:</span>
                    <span><strong>${answeredPlayers}/${totalPlayers}</strong> (${percentage}%)</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${percentage}%; background: var(--primary);"></div>
                </div>
                ${this.answerSubmitted ? '<div style="color: var(--success); margin-top: 5px; font-size: 0.8em;">✅ You have answered!</div>' : ''}
                ${percentage === 100 ? '<div style="color: var(--success); margin-top: 5px; font-weight: bold;">🎯 All players answered! Moving to next question...</div>' : ''}
            </div>
        `;
    }

    updateAllLeaderboards() {
        this.updateWaitingLeaderboard();
        this.updateGameLeaderboard();
        this.updateFinalLeaderboard();
    }

    // FIXED: Update waiting leaderboard with proper Number Hunt display
    updateWaitingLeaderboard() {
        const leaderboardContainer = document.getElementById('waiting-leaderboard');
        if (!leaderboardContainer) return;
        
        let players = [];
        
        if (this.gameMode === 'quiz') {
            players = Object.values(this.currentGame?.players || {}).sort((a, b) => (b.score || 0) - (a.score || 0));
        } else {
            players = Object.values(this.currentGame?.players || {}).sort((a, b) => {
                if (a.numberHuntCompleted && !b.numberHuntCompleted) return -1;
                if (!a.numberHuntCompleted && b.numberHuntCompleted) return 1;
                if (a.numberHuntCompleted && b.numberHuntCompleted) {
                    return a.completionTime - b.completionTime;
                }
                const aProgress = a.numberHuntProgress?.currentNumber || 0;
                const bProgress = b.numberHuntProgress?.currentNumber || 0;
                return bProgress - aProgress;
            });
        }
        
        if (players.length === 0) {
            leaderboardContainer.innerHTML = '<p class="no-data">No players yet</p>';
            return;
        }

        leaderboardContainer.innerHTML = players.map((player, index) => {
            let medal = '';
            if (index === 0) medal = '🥇';
            else if (index === 1) medal = '🥈';
            else if (index === 2) medal = '🥉';
            
            let performanceText = '';
            if (this.gameMode === 'quiz') {
                performanceText = '';
            } else {
                const progress = player.numberHuntProgress?.currentNumber || 0;
                const numbersFound = Math.min(progress - 1, this.currentGame.numberHuntMaxNumber || 50);
                if (player.numberHuntCompleted) {
                    performanceText = `<br><small>✅ COMPLETED in ${this.formatTime(player.completionTime)}</small>`;
                } else {
                    performanceText = `<br><small>Progress: ${numbersFound}/${this.currentGame.numberHuntMaxNumber || 50}</small>`;
                }
            }
            
            return `
                <div class="leaderboard-item ${player.id === this.playerId ? 'you' : ''}">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span class="position">${medal} ${index + 1}</span>
                        <span>${player.name} ${player.id === this.playerId ? '(You)' : ''}${performanceText}</span>
                    </div>
                    <div style="font-weight: bold;">${player.score || 0}</div>
                </div>
            `;
        }).join('');
        
        if (this.gameMode === 'numberHunt' && players.some(p => p.numberHuntCompleted)) {
            const completedPlayers = players.filter(p => p.numberHuntCompleted);
            const fastestPlayer = completedPlayers.sort((a, b) => a.completionTime - b.completionTime)[0];
            
            leaderboardContainer.innerHTML += `
                <div style="margin-top: 15px; padding: 10px; background: var(--success); color: #000; border-radius: 8px; text-align: center;">
                    <strong>🎉 ${fastestPlayer.name} completed first!</strong>
                    <br>
                    <small>Time: ${this.formatTime(fastestPlayer.completionTime)}</small>
                </div>
            `;
        }
    }

    // FIXED: Update game leaderboard with proper Number Hunt display
    updateGameLeaderboard() {
        const leaderboardContainer = document.getElementById('game-leaderboard');
        if (!leaderboardContainer) return;
        
        let players = [];
        
        if (this.gameMode === 'quiz') {
            players = Object.values(this.currentGame?.players || {}).sort((a, b) => (b.score || 0) - (a.score || 0));
        } else {
            players = Object.values(this.currentGame?.players || {}).sort((a, b) => {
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

        leaderboardContainer.innerHTML = players.map((player, index) => {
            let medal = '';
            if (index === 0) medal = '🥇';
            else if (index === 1) medal = '🥈';
            else if (index === 2) medal = '🥉';
            
            let performanceText = '';
            if (this.gameMode === 'quiz') {
                const lastAnswerTime = player.lastAnswer ? `<br><small>Last: ${this.formatTime(player.lastAnswer.responseTime)}</small>` : '';
                performanceText = lastAnswerTime;
            } else {
                const progress = player.numberHuntProgress?.currentNumber || 0;
                const numbersFound = Math.min(progress - 1, this.currentGame.numberHuntMaxNumber || 50);
                if (player.numberHuntCompleted) {
                    performanceText = `<br><small>✅ COMPLETED in ${this.formatTime(player.completionTime)}</small>`;
                } else {
                    performanceText = `<br><small>Progress: ${numbersFound}/${this.currentGame.numberHuntMaxNumber || 50}</small>`;
                }
            }
            
            return `
                <div class="leaderboard-item ${player.id === this.playerId ? 'you' : ''}">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span class="position">${medal} ${index + 1}</span>
                        <span>${player.name} ${player.id === this.playerId ? '(You)' : ''}${performanceText}</span>
                    </div>
                    <div style="font-weight: bold;">${player.score || 0}</div>
                </div>
            `;
        }).join('');
        
        if (this.gameMode === 'numberHunt' && players.some(p => p.numberHuntCompleted)) {
            const completedPlayers = players.filter(p => p.numberHuntCompleted);
            const fastestPlayer = completedPlayers.sort((a, b) => a.completionTime - b.completionTime)[0];
            
            leaderboardContainer.innerHTML += `
                <div style="margin-top: 15px; padding: 10px; background: var(--success); color: #000; border-radius: 8px; text-align: center;">
                    <strong>🎉 ${fastestPlayer.name} completed first!</strong>
                    <br>
                    <small>Time: ${this.formatTime(fastestPlayer.completionTime)}</small>
                    <br>
                    <small>Game ending in 1 second...</small>
                </div>
            `;
        }
    }

    updateFinalLeaderboard() {
        const leaderboardContainer = document.getElementById('final-leaderboard');
        if (!leaderboardContainer) return;
        
        const players = Object.values(this.currentGame?.players || {}).sort((a, b) => (b.score || 0) - (a.score || 0));
        
        if (players.length === 0) {
            leaderboardContainer.innerHTML = '<p class="no-data">No players yet</p>';
            return;
        }

        leaderboardContainer.innerHTML = players.map((player, index) => {
            let medal = '';
            if (index === 0) medal = '🥇';
            else if (index === 1) medal = '🥈';
            else if (index === 2) medal = '🥉';
            
            let performance = { correct: 0, total: 0 };
            if (this.gameMode === 'quiz') {
                performance = this.calculatePlayerPerformance(player.id);
            } else {
                performance.total = this.currentGame.numberHuntMaxNumber || 50;
                const progress = player.numberHuntProgress?.currentNumber || 0;
                performance.correct = Math.min(progress - 1, performance.total);
            }
            
            const accuracy = performance.total > 0 ? Math.round((performance.correct / performance.total) * 100) : 0;
            
            let additionalInfo = '';
            if (this.gameMode === 'numberHunt' && player.numberHuntCompleted) {
                additionalInfo = `<br><small>Completed in ${this.formatTime(player.completionTime)}</small>`;
            }
            
            return `
                <div class="leaderboard-item ${player.id === this.playerId ? 'you' : ''} ${index < 3 ? 'top-three' : ''}">
                    <div style="display: flex; align-items: center; gap: 15px;">
                        <span class="position" style="font-size: 1.3em;">${medal} ${index + 1}</span>
                        <div style="flex: 1;">
                            <div style="font-weight: bold; font-size: 1.1em;">
                                ${player.name} ${player.id === this.playerId ? '(You)' : ''}
                            </div>
                            <div style="color: var(--text-secondary); font-size: 0.9em;">
                                ${player.score || 0} points • ${performance.correct}/${performance.total} ${this.gameMode === 'quiz' ? 'correct' : 'numbers'} (${accuracy}%)${additionalInfo}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    calculatePlayerPerformance(playerId) {
        if (!this.currentGame?.finalResults?.questionResults) {
            return { correct: 0, total: 0 };
        }
        
        let correct = 0;
        let total = 0;
        
        this.currentGame.finalResults.questionResults.forEach(questionResult => {
            const playerResult = questionResult.playerResults.find(p => p.playerId === playerId);
            if (playerResult) {
                total++;
                if (playerResult.correct) correct++;
            }
        });
        
        return { correct, total };
    }

    showFinalResults() {
        const players = Object.values(this.currentGame?.players || {}).sort((a, b) => (b.score || 0) - (a.score || 0));
        
        const currentPlayer = players.find(p => p.id === this.playerId);
        if (currentPlayer) {
            document.getElementById('final-score').textContent = currentPlayer.score || 0;
            this.score = currentPlayer.score || 0;
        }
        
        if (this.gameMode === 'quiz') {
            document.getElementById('quiz-results-section').style.display = 'block';
            document.getElementById('number-hunt-results-section').style.display = 'none';
        } else {
            document.getElementById('quiz-results-section').style.display = 'none';
            document.getElementById('number-hunt-results-section').style.display = 'block';
            this.showNumberHuntStats();
        }
        
        this.updateFinalLeaderboard();
        
        if (this.gameMode === 'quiz') {
            this.showQuestionHistory();
        }
        
        if (currentPlayer) {
            const position = players.findIndex(p => p.id === this.playerId) + 1;
            this.showAchievementMessage(position, players.length);
        }
    }

    showNumberHuntStats() {
        const statsContainer = document.getElementById('number-hunt-stats');
        const currentPlayer = this.currentGame.players[this.playerId];
        
        if (!currentPlayer) return;
        
        const progress = currentPlayer.numberHuntProgress?.currentNumber || 1;
        const maxNumber = this.currentGame.numberHuntMaxNumber || 50;
        const numbersFound = Math.min(progress - 1, maxNumber);
        const completed = progress > maxNumber;
        
        statsContainer.innerHTML = `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin: 20px 0;">
                <div style="text-align: center; padding: 20px; background: #2a2a2a; border-radius: 10px;">
                    <div style="font-size: 2.5em; color: var(--primary);">${numbersFound}</div>
                    <div>Numbers Found</div>
                </div>
                <div style="text-align: center; padding: 20px; background: #2a2a2a; border-radius: 10px;">
                    <div style="font-size: 2.5em; color: ${completed ? 'var(--success)' : 'var(--warning)'};">${completed ? '✅' : '⏳'}</div>
                    <div>Status</div>
                </div>
                <div style="text-align: center; padding: 20px; background: #2a2a2a; border-radius: 10px;">
                    <div style="font-size: 2.5em; color: var(--info);">${Math.round((numbersFound / maxNumber) * 100)}%</div>
                    <div>Completion</div>
                </div>
            </div>
            
            ${completed && currentPlayer.completionTime ? `
                <div style="text-align: center; padding: 20px; background: var(--success); color: #000; border-radius: 10px; margin: 15px 0;">
                    <h3>🏆 Completed!</h3>
                    <p>You finished in <strong>${this.formatTime(currentPlayer.completionTime)}</strong></p>
                    <p>Final Score: <strong>${currentPlayer.score || 0}</strong> points</p>
                </div>
            ` : `
                <div style="text-align: center; padding: 20px; background: var(--warning); color: #000; border-radius: 10px; margin: 15px 0;">
                    <h3>⏳ Game Ended</h3>
                    <p>You found <strong>${numbersFound}</strong> out of <strong>${maxNumber}</strong> numbers</p>
                    <p>Final Score: <strong>${currentPlayer.score || 0}</strong> points</p>
                </div>
            `}
        `;
    }

    showQuestionHistory() {
        const historyContainer = document.getElementById('question-history');
        if (!historyContainer || !this.questionHistory.length) return;
        
        historyContainer.innerHTML = this.questionHistory.map((result, qIndex) => {
            const playerResult = result.playerResults.find(p => p.playerId === this.playerId);
            const isCorrect = playerResult?.correct || false;
            const points = playerResult?.points || 0;
            const answerGiven = playerResult ? String.fromCharCode(65 + playerResult.answer) : 'None';
            const correctAnswer = String.fromCharCode(65 + result.correctAnswer);
            const responseTime = playerResult?.responseTime ? `${this.formatTime(playerResult.responseTime)}` : 'N/A';
            
            return `
                <div class="question-history-item ${isCorrect ? 'correct' : 'incorrect'}">
                    <div style="display: flex; justify-content: space-between; align-items: center; padding: 15px; background: #2a2a2a; border-radius: 8px; margin: 10px 0;">
                        <div style="flex: 1;">
                            <strong>Q${qIndex + 1}:</strong> ${result.questionText}
                            <div style="font-size: 0.9em; color: var(--text-secondary); margin-top: 5px;">
                                Your answer: ${answerGiven} • 
                                Correct: ${correctAnswer} • 
                                ${isCorrect ? '✅' : '❌'} • +${points} points • Time: ${responseTime}
                            </div>
                        </div>
                        <div style="text-align: right; min-width: 100px;">
                            <div style="color: ${isCorrect ? 'var(--success)' : 'var(--danger)'}; font-weight: bold;">
                                ${isCorrect ? 'Correct' : 'Incorrect'}
                            </div>
                            <div style="font-size: 0.9em; color: var(--text-secondary);">
                                +${points} pts
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    showAchievementMessage(position, totalPlayers) {
        let message = '';
        let subMessage = '';
        
        if (position === 1) {
            message = '🏆 CHAMPION!';
            subMessage = 'YOU WON THE GAME!';
        } else if (position === 2) {
            message = '🥈 SILVER MEDAL!';
            subMessage = 'AMAZING PERFORMANCE!';
        } else if (position === 3) {
            message = '🥉 BRONZE MEDAL!';
            subMessage = 'EXCELLENT WORK!';
        } else if (position <= Math.ceil(totalPlayers / 4)) {
            message = '🎯 TOP QUARTER!';
            subMessage = 'GREAT JOB!';
        } else if (position <= Math.ceil(totalPlayers / 2)) {
            message = '⭐ TOP HALF!';
            subMessage = 'WELL PLAYED!';
        } else {
            message = '👍 GOOD EFFORT!';
            subMessage = 'BETTER LUCK NEXT TIME!';
        }
        
        const resultsContainer = document.getElementById('results-screen');
        const achievementElement = document.createElement('div');
        achievementElement.className = 'achievement-message';
        achievementElement.innerHTML = `
            <div style="text-align: center; padding: 25px; background: linear-gradient(135deg, var(--primary), #6c5ce7); border-radius: 15px; margin: 20px 0;">
                <div style="font-size: 2em; font-weight: bold; margin-bottom: 10px;">${message}</div>
                <div style="font-size: 1.3em; margin-bottom: 15px;">${subMessage}</div>
                <div style="font-size: 1.1em;">
                    Final Position: <strong>#${position}</strong> out of <strong>${totalPlayers}</strong> players
                </div>
                <div style="font-size: 1em; margin-top: 10px;">
                    Score: <strong>${this.score}</strong> points • 
                    ${this.gameMode === 'quiz' ? 
                        `Accuracy: <strong>${this.playerPerformance.total > 0 ? Math.round((this.playerPerformance.correct / this.playerPerformance.total) * 100) : 0}%</strong>` :
                        `Progress: <strong>${this.numberHuntProgress.currentNumber - 1}/${this.currentGame.numberHuntMaxNumber || 50}</strong> numbers`
                    }
                </div>
            </div>
        `;
        
        const finalScoreElement = resultsContainer.querySelector('.player-final-score');
        if (finalScoreElement) {
            const existingAchievement = finalScoreElement.querySelector('.achievement-message');
            if (existingAchievement) existingAchievement.remove();
            finalScoreElement.appendChild(achievementElement);
        }
    }

    showScreen(screenId) {
        console.log('🖥️ Switching to screen:', screenId);
        
        const screens = [
            'join-screen',
            'waiting-screen', 
            'quiz-game-screen',
            'number-hunt-screen',
            'results-screen'
        ];
        
        screens.forEach(screen => {
            const element = document.getElementById(screen);
            if (element) {
                element.classList.add('hidden');
            }
        });
        
        const targetScreen = document.getElementById(screenId);
        if (targetScreen) {
            targetScreen.classList.remove('hidden');
        }
    }

    async leaveGame() {
        if (this.playerId && this.gamePin) {
            try {
                await window.sharedStorage.deleteData(`games/${this.gamePin}/players/${this.playerId}`);
            } catch (error) {
                console.error('Error leaving game:', error);
            }
        }
        
        this.reset();
        this.showScreen('join-screen');
    }

    playAgain() {
        this.reset();
        this.showScreen('join-screen');
        if (this.gamePin) {
            document.getElementById('game-pin').value = this.gamePin;
        }
    }

    reset() {
        this.playerId = null;
        this.playerName = null;
        this.gamePin = null;
        this.currentGame = null;
        this.score = 0;
        this.currentQuestion = null;
        this.selectedAnswer = null;
        this.gameState = 'joining';
        this.answerSubmitted = false;
        this.playerPerformance = { correct: 0, total: 0 };
        this.questionHistory = [];
        this.gameEnded = false;
        this.questionStartTime = null;
        this.elapsedTime = 0;
        this.gameMode = 'quiz';
        this.numberHuntProgress = { currentNumber: 1 };
        this.numberHuntNumbers = [];
        this.numberHuntStartTime = null;
        this.completionTime = null;
        
        if (this.currentTimer) {
            clearInterval(this.currentTimer);
            this.currentTimer = null;
        }
        if (this.numberHuntTimer) {
            clearInterval(this.numberHuntTimer);
            this.numberHuntTimer = null;
        }
    }
}

let player;

function initPlayer() {
    player = new GamePlayer();
    window.joinGame = () => player.joinGame();
    window.leaveGame = () => player.leaveGame();
    window.playAgain = () => player.playAgain();
    window.player = player;
}

document.addEventListener('DOMContentLoaded', function() {
    setTimeout(initPlayer, 3000);
});