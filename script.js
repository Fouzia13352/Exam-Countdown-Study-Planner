document.addEventListener('DOMContentLoaded', function() {
    const studyForm = document.getElementById('studyForm');
    const topicsContainer = document.getElementById('topicsContainer');
    const addTopicBtn = document.getElementById('addTopicBtn');
    const togglePlansBtn = document.getElementById('togglePlansBtn');
    const plansContainer = document.getElementById('plansContainer');
    const liveCountdowns = document.getElementById('liveCountdowns');
    const notification = document.getElementById('notification');
    
    let savedPlans = JSON.parse(localStorage.getItem('studyPlans')) || [];
    let countdownInterval;

    // Initialize the app
    function init() {
        addTopicRow();
        displayPlans();
        startLiveCountdowns();
        setMinDate();
    }

    // Set minimum date to today
    function setMinDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('examDate').setAttribute('min', today);
    }

    // Add topic row with enhanced UI
    function addTopicRow() {
        const topicGroup = document.createElement('div');
        topicGroup.className = 'topic-group fade-in';
        topicGroup.innerHTML = `
            <div class="form-group">
                <label><i class="fas fa-bookmark"></i> Topic Name</label>
                <input type="text" class="form-input topic" placeholder="e.g., Mathematics, Physics, Chemistry..." required>
            </div>
            <div class="form-group">
                <label><i class="fas fa-list"></i> Sub-topics (comma separated)</label>
                <input type="text" class="form-input subtopics" placeholder="e.g., Algebra, Geometry, Calculus...">
            </div>
            <div class="form-group">
                <label><i class="fas fa-clock"></i> Hours Needed</label>
                <input type="number" class="form-input hoursNeeded" min="1" max="100" value="5" required>
            </div>
            <button type="button" class="remove-topic-btn" title="Remove Topic">
                <i class="fas fa-trash"></i>
            </button>
        `;
        topicsContainer.appendChild(topicGroup);
    }

    // Event Listeners
    addTopicBtn.addEventListener('click', addTopicRow);
    
    topicsContainer.addEventListener('click', function(e) {
        if (e.target.closest('.remove-topic-btn')) {
            const topicGroup = e.target.closest('.topic-group');
            if (topicGroup && topicsContainer.children.length > 1) {
                topicGroup.style.transform = 'translateX(-100%)';
                topicGroup.style.opacity = '0';
                setTimeout(() => topicGroup.remove(), 300);
            }
        }
    });
    
    togglePlansBtn.addEventListener('click', function() {
        const isHidden = plansContainer.classList.contains('hidden');
        plansContainer.classList.toggle('hidden');
        togglePlansBtn.innerHTML = isHidden ? 
            '<i class="fas fa-eye-slash"></i> Hide Plans' : 
            '<i class="fas fa-eye"></i> Show Plans';
    });
    
    studyForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const examName = document.getElementById('examName').value.trim();
        const examDate = document.getElementById('examDate').value;
        const studyHours = parseInt(document.getElementById('studyHours').value);
        
        if (!examName || !examDate || isNaN(studyHours)) {
            showNotification('Please fill all required fields', 'error');
            return;
        }

        const selectedDate = new Date(examDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (selectedDate <= today) {
            showNotification('Exam date must be in the future', 'error');
            return;
        }
        
        const topics = collectTopics();
        if (topics.length === 0) {
            showNotification('Please add at least one valid topic', 'error');
            return;
        }
        
        const studyPlan = createStudyPlan(examName, examDate, studyHours, topics);
        savedPlans.push(studyPlan);
        localStorage.setItem('studyPlans', JSON.stringify(savedPlans));
        
        showNotification('Study plan generated successfully!', 'success');
        displayPlans();
        updateLiveCountdowns();
        resetForm();
    });

    // Collect topics from form
    function collectTopics() {
        const topics = [];
        const topicGroups = document.querySelectorAll('.topic-group');
        
        topicGroups.forEach(group => {
            const topic = group.querySelector('.topic').value.trim();
            const subtopics = group.querySelector('.subtopics').value.trim();
            const hoursNeeded = parseInt(group.querySelector('.hoursNeeded').value);
            
            if (topic && !isNaN(hoursNeeded) && hoursNeeded > 0) {
                topics.push({
                    topic,
                    subtopics: subtopics ? subtopics.split(',').map(s => s.trim()).filter(s => s) : [],
                    hoursNeeded
                });
            }
        });
        
        return topics;
    }

    // Reset form
    function resetForm() {
        studyForm.reset();
        topicsContainer.innerHTML = '';
        addTopicRow();
    }

    // Show notification with animation
    function showNotification(message, type = 'success') {
        notification.querySelector('span').textContent = message;
        notification.className = `notification show ${type}`;
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 4000);
    }

    // Start live countdowns
    function startLiveCountdowns() {
        updateLiveCountdowns();
        countdownInterval = setInterval(updateLiveCountdowns, 1000);
    }

    // Update live countdowns
    function updateLiveCountdowns() {
        const activeExams = savedPlans.filter(plan => {
            const examDate = new Date(plan.examDate);
            const now = new Date();
            return examDate > now;
        });

        if (activeExams.length === 0) {
            liveCountdowns.innerHTML = '';
            return;
        }

        liveCountdowns.innerHTML = activeExams.map(plan => {
            const countdown = calculateCountdown(plan.examDate);
            const urgencyClass = getUrgencyClass(countdown.totalDays);
            
            return `
                <div class="countdown-card ${urgencyClass}">
                    <div class="countdown-title">
                        <i class="fas fa-graduation-cap"></i>
                        ${plan.examName}
                    </div>
                    <div class="countdown-timer">
                        <div class="time-unit">
                            <span class="time-value">${countdown.days}</span>
                            <span class="time-label">Days</span>
                        </div>
                        <div class="time-unit">
                            <span class="time-value">${countdown.hours}</span>
                            <span class="time-label">Hours</span>
                        </div>
                        <div class="time-unit">
                            <span class="time-value">${countdown.minutes}</span>
                            <span class="time-label">Minutes</span>
                        </div>
                        <div class="time-unit">
                            <span class="time-value">${countdown.seconds}</span>
                            <span class="time-label">Seconds</span>
                        </div>
                    </div>
                    <div class="countdown-status ${getStatusClass(countdown.totalDays)}">
                        ${getStatusText(countdown.totalDays)}
                    </div>
                </div>
            `;
        }).join('');
    }

    // Calculate countdown
    function calculateCountdown(examDate) {
        const now = new Date().getTime();
        const exam = new Date(examDate).getTime();
        const difference = exam - now;

        if (difference <= 0) {
            return { days: 0, hours: 0, minutes: 0, seconds: 0, totalDays: 0 };
        }

        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);

        return { days, hours, minutes, seconds, totalDays: days };
    }

    // Get urgency class for animations
    function getUrgencyClass(days) {
        if (days < 3) return 'urgent';
        if (days < 7) return 'warning';
        return 'safe';
    }

    // Get status class for styling
    function getStatusClass(days) {
        if (days < 3) return 'urgent';
        if (days < 7) return 'warning';
        return 'safe';
    }

    // Get status text
    function getStatusText(days) {
        if (days < 1) return 'EXAM TODAY!';
        if (days < 3) return 'URGENT - Final Review!';
        if (days < 7) return 'Warning - Intensive Study';
        if (days < 30) return 'On Track - Regular Study';
        return 'Plenty of Time - Plan Ahead';
    }

    // Display all plans
    function displayPlans() {
        if (savedPlans.length === 0) {
            plansContainer.innerHTML = '<p style="text-align: center; color: var(--text-light); padding: 40px;">No study plans created yet. Create your first plan above!</p>';
            return;
        }
        
        plansContainer.innerHTML = savedPlans.map((plan, index) => {
            const today = new Date();
            const examDate = new Date(plan.examDate);
            const timeDiff = examDate - today;
            const daysLeft = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
            
            return `
                <div class="plan-card fade-in">
                    <button class="delete-plan" data-index="${index}" title="Delete Plan">
                        <i class="fas fa-trash"></i>
                    </button>
                    <h3>
                        <i class="fas fa-book-open"></i>
                        ${plan.examName}
                    </h3>
                    <div class="exam-date">
                        <i class="fas fa-calendar-alt"></i>
                        Exam Date: ${formatDate(plan.examDate)}
                    </div>
                    <div class="days-left">
                        ${daysLeft > 0 ? `${daysLeft} days remaining` : 'Exam completed'}
                    </div>
                    <div class="flowchart">
                        ${generateFlowchartHTML(plan.schedule, plan.examDate)}
                    </div>
                </div>
            `;
        }).join('');
        
        // Add event listeners for delete buttons
        document.querySelectorAll('.delete-plan').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                const index = parseInt(this.getAttribute('data-index'));
                deletePlan(index);
            });
        });
    }

    // Delete plan with confirmation
    function deletePlan(index) {
        if (confirm(`Are you sure you want to delete the study plan for "${savedPlans[index].examName}"?`)) {
            savedPlans.splice(index, 1);
            localStorage.setItem('studyPlans', JSON.stringify(savedPlans));
            displayPlans();
            updateLiveCountdowns();
            showNotification('Study plan deleted successfully!', 'success');
        }
    }

    // Create study plan with improved algorithm
    function createStudyPlan(examName, examDate, studyHours, topics) {
        const totalHoursNeeded = topics.reduce((sum, topic) => sum + topic.hoursNeeded, 0);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const examDay = new Date(examDate);
        examDay.setHours(0, 0, 0, 0);
        const timeDiff = examDay - today;
        const daysAvailable = Math.max(1, Math.ceil(timeDiff / (1000 * 60 * 60 * 24)));
        const totalHoursAvailable = daysAvailable * studyHours;
        
        const schedule = [];
        let currentDate = new Date(today);
        
        // Distribute topics across available days
        topics.forEach(topic => {
            let remainingHours = topic.hoursNeeded;
            
            while (remainingHours > 0 && currentDate < examDay) {
                const hoursToday = Math.min(studyHours, remainingHours);
                const dateStr = formatDate(currentDate);
                
                let daySchedule = schedule.find(item => item.date === dateStr);
                if (!daySchedule) {
                    daySchedule = { date: dateStr, topics: [], totalHours: 0 };
                    schedule.push(daySchedule);
                }
                
                // Only add if we haven't exceeded daily limit
                if (daySchedule.totalHours + hoursToday <= studyHours) {
                    daySchedule.topics.push({
                        name: topic.topic,
                        subtopics: topic.subtopics,
                        hours: hoursToday
                    });
                    daySchedule.totalHours += hoursToday;
                    remainingHours -= hoursToday;
                }
                
                currentDate.setDate(currentDate.getDate() + 1);
            }
        });
        
        return {
            examName,
            examDate,
            studyHours,
            totalHoursNeeded,
            totalHoursAvailable,
            daysAvailable,
            schedule,
            createdAt: new Date().toISOString()
        };
    }

    // Generate enhanced flowchart HTML
    function generateFlowchartHTML(schedule, examDate) {
        if (!schedule || schedule.length === 0) {
            return '<p style="text-align: center; color: var(--text-light);">No schedule generated</p>';
        }
        
        let html = '<div class="flowchart-container">';
        
        // Start node
        html += `
            <div class="flowchart-node start-node">
                <div class="node-content">
                    <div class="node-title">
                        <i class="fas fa-play-circle"></i>
                        Start Studying
                    </div>
                    <div class="node-date">Begin: ${formatDate(new Date())}</div>
                </div>
            </div>
            <div class="flowchart-arrow"></div>
        `;
        
        // Study days
        schedule.forEach((day, index) => {
            html += `
                <div class="flowchart-node study-node">
                    <div class="node-content">
                        <div class="node-title">
                            <i class="fas fa-calendar-day"></i>
                            Study Day ${index + 1}
                        </div>
                        <div class="node-date">${formatDateLong(day.date)}</div>
                        <div class="node-topics">
                            ${day.topics.map(topic => `
                                <div class="node-topic">
                                    <strong>
                                        <i class="fas fa-book"></i>
                                        ${topic.name}
                                    </strong>
                                    <span style="float: right; color: var(--primary-color); font-weight: 600;">
                                        ${topic.hours}h
                                    </span>
                                    ${topic.subtopics && topic.subtopics.length > 0 ? 
                                        `<div class="node-subtopics">
                                            <i class="fas fa-list-ul"></i>
                                            ${topic.subtopics.join(' • ')}
                                        </div>` : ''}
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
                <div class="flowchart-arrow"></div>
            `;
        });
        
        // Exam day
        html += `
            <div class="flowchart-node exam-node">
                <div class="node-content">
                    <div class="node-title">
                        <i class="fas fa-graduation-cap"></i>
                        EXAM DAY!
                    </div>
                    <div class="node-date">${formatDateLong(examDate)}</div>
                    <div style="margin-top: 10px; font-weight: 500; color: var(--text-dark);">
                        <i class="fas fa-star"></i>
                        You've got this!
                    </div>
                </div>
            </div>
        `;
        
        return html + '</div>';
    }

    // Format date (YYYY-MM-DD)
    function formatDate(date) {
        const d = new Date(date);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    // Format date (long format)
    function formatDateLong(date) {
        const d = new Date(date);
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        return d.toLocaleDateString('en-US', options);
    }

    // Cleanup on page unload
    window.addEventListener('beforeunload', () => {
        if (countdownInterval) {
            clearInterval(countdownInterval);
        }
    });

    // Initialize the application
    init();
});
