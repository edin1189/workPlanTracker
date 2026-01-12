// Initialize Chart.js
let hoursChart;

// Current date display
document.getElementById('currentDate').textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
});

document.getElementById('currentYear').textContent = new Date().getFullYear();

// Set default date values to today
const today = new Date().toISOString().split('T')[0];
const yesterday = new Date();
yesterday.setDate(yesterday.getDate() - 1);
const yesterdayStr = yesterday.toISOString().split('T')[0];

// Set default dates to yesterday for past entries
document.getElementById('shiftDate').value = yesterdayStr;
document.getElementById('vacationStart').value = today;
document.getElementById('vacationEnd').value = today;
document.getElementById('sickDate').value = yesterdayStr;
document.getElementById('breakDate').value = yesterdayStr;

// Tab switching functionality
document.querySelectorAll('.sidebar li').forEach(tab => {
    tab.addEventListener('click', () => {
        // Remove active class from all tabs
        document.querySelectorAll('.sidebar li').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        // Add active class to clicked tab
        tab.classList.add('active');
        document.getElementById(tab.dataset.tab).classList.add('active');
        
        // Update dashboard when switching to it
        if (tab.dataset.tab === 'dashboard') {
            updateDashboard();
        } else if (tab.dataset.tab === 'work-hours') {
            updateWorkHoursChart();
        }
    });
});

// Data Storage Functions
function getStorage(key) {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
}

function setStorage(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

// Calculate break based on shift hours
function calculateBreak(shiftHours) {
    if (shiftHours > 9) {
        return 45; // 45 minutes break for shifts over 9 hours
    } else if (shiftHours > 6) {
        return 30; // 30 minutes break for shifts over 6 hours
    }
    return 0; // No break for 6 hours or less
}

// Calculate net hours (total hours minus break time)
function calculateNetHours(startTime, endTime) {
    const start = new Date(`2000-01-01T${startTime}`);
    const end = new Date(`2000-01-01T${endTime}`);
    let totalHours = (end - start) / (1000 * 60 * 60);
    
    if (totalHours < 0) totalHours += 24; // Handle overnight shifts
    
    const breakMinutes = calculateBreak(totalHours);
    const breakHours = breakMinutes / 60;
    const netHours = totalHours - breakHours;
    
    return {
        totalHours: totalHours.toFixed(2),
        breakMinutes: breakMinutes,
        netHours: netHours.toFixed(2)
    };
}

// Shift Planner
document.getElementById('saveShift').addEventListener('click', () => {
    const startTime = document.getElementById('shiftStart').value;
    const endTime = document.getElementById('shiftEnd').value;
    const shiftDate = document.getElementById('shiftDate').value;
    
    if (!startTime || !endTime) {
        alert('Please enter both start and end times');
        return;
    }
    
    if (!shiftDate) {
        alert('Please select a date');
        return;
    }
    
    const calculations = calculateNetHours(startTime, endTime);
    
    const shift = {
        id: Date.now(),
        date: shiftDate,
        start: startTime,
        end: endTime,
        type: document.getElementById('shiftType').value,
        totalHours: calculations.totalHours,
        breakMinutes: calculations.breakMinutes,
        netHours: calculations.netHours
    };
    
    const shifts = getStorage('shifts');
    shifts.push(shift);
    setStorage('shifts', shifts);
    
    updateShiftsTable();
    clearShiftForm();
    updateDashboard();
    
    // Show break information
    if (calculations.breakMinutes > 0) {
        alert(`Shift saved!\n\nDate: ${shiftDate}\nTotal hours: ${calculations.totalHours}\nBreak deducted: ${calculations.breakMinutes} minutes\nNet working hours: ${calculations.netHours}`);
    } else {
        alert(`Shift saved!\n\nDate: ${shiftDate}\nTotal hours: ${calculations.totalHours}\nNo break required\nNet working hours: ${calculations.netHours}`);
    }
});

function updateShiftsTable() {
    const tbody = document.getElementById('shiftsTableBody');
    const shifts = getStorage('shifts');
    
    // Sort shifts by date (newest first)
    const sortedShifts = shifts.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    tbody.innerHTML = sortedShifts.map(shift => `
        <tr>
            <td>${new Date(shift.date).toLocaleDateString()}</td>
            <td>${shift.start}</td>
            <td>${shift.end}</td>
            <td>
                <div class="hours-details">
                    <div>Total: ${shift.totalHours} hrs</div>
                    <div class="break-info">Break: ${shift.breakMinutes}min</div>
                    <div class="net-hours">Net: ${shift.netHours} hrs</div>
                </div>
            </td>
            <td><span class="shift-type ${shift.type}">${shift.type}</span></td>
            <td><button class="delete-btn" onclick="deleteShift(${shift.id})">Delete</button></td>
        </tr>
    `).join('');
}

function deleteShift(id) {
    let shifts = getStorage('shifts');
    shifts = shifts.filter(shift => shift.id !== id);
    setStorage('shifts', shifts);
    updateShiftsTable();
    updateDashboard();
}

function clearShiftForm() {
    document.getElementById('shiftStart').value = '';
    document.getElementById('shiftEnd').value = '';
    // Keep the date as is for adding multiple entries on same date
}

// Vacation Tracker
document.getElementById('saveVacation').addEventListener('click', () => {
    const vacation = {
        id: Date.now(),
        start: document.getElementById('vacationStart').value,
        end: document.getElementById('vacationEnd').value,
        type: document.getElementById('vacationType').value
    };
    
    const vacations = getStorage('vacations');
    vacations.push(vacation);
    setStorage('vacations', vacations);
    
    updateVacationList();
    clearVacationForm();
    updateDashboard();
    alert('Vacation saved successfully!');
});

function updateVacationList() {
    const list = document.getElementById('vacationList');
    const vacations = getStorage('vacations');
    
    // Sort vacations by start date (newest first)
    const sortedVacations = vacations.sort((a, b) => new Date(b.start) - new Date(a.start));
    
    list.innerHTML = sortedVacations.map(vacation => `
        <li>
            ${new Date(vacation.start).toLocaleDateString()} - ${new Date(vacation.end).toLocaleDateString()}
            (${vacation.type})
            <button class="delete-btn" onclick="deleteVacation(${vacation.id})">Delete</button>
        </li>
    `).join('');
}

function deleteVacation(id) {
    let vacations = getStorage('vacations');
    vacations = vacations.filter(vacation => vacation.id !== id);
    setStorage('vacations', vacations);
    updateVacationList();
    updateDashboard();
}

function clearVacationForm() {
    // Keep the dates as is for adding similar entries
}

// Sick Leave Tracker
document.getElementById('saveSickLeave').addEventListener('click', () => {
    const sickLeave = {
        id: Date.now(),
        date: document.getElementById('sickDate').value,
        duration: document.getElementById('sickDuration').value,
        notes: document.getElementById('sickNotes').value
    };
    
    const sickLeaves = getStorage('sickLeaves');
    sickLeaves.push(sickLeave);
    setStorage('sickLeaves', sickLeaves);
    
    updateSickLeaveList();
    clearSickLeaveForm();
    updateDashboard();
    alert('Sick leave saved successfully!');
});

function updateSickLeaveList() {
    const list = document.getElementById('sickLeaveList');
    const sickLeaves = getStorage('sickLeaves');
    
    // Sort sick leaves by date (newest first)
    const sortedSickLeaves = sickLeaves.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    list.innerHTML = sortedSickLeaves.map(sick => `
        <li>
            ${new Date(sick.date).toLocaleDateString()} - ${sick.duration} day(s)
            ${sick.notes ? `<br><small>${sick.notes}</small>` : ''}
            <button class="delete-btn" onclick="deleteSickLeave(${sick.id})">Delete</button>
        </li>
    `).join('');
}

function deleteSickLeave(id) {
    let sickLeaves = getStorage('sickLeaves');
    sickLeaves = sickLeaves.filter(sick => sick.id !== id);
    setStorage('sickLeaves', sickLeaves);
    updateSickLeaveList();
    updateDashboard();
}

function clearSickLeaveForm() {
    document.getElementById('sickDuration').value = '1';
    document.getElementById('sickNotes').value = '';
    // Keep the date as is for adding multiple entries on same date
}

// Break Tracker (Manual breaks - separate from automatic shift breaks)
document.getElementById('saveBreak').addEventListener('click', () => {
    const breakTime = {
        id: Date.now(),
        date: document.getElementById('breakDate').value,
        duration: document.getElementById('breakDuration').value,
        type: document.getElementById('breakType').value
    };
    
    const breaks = getStorage('breaks');
    breaks.push(breakTime);
    setStorage('breaks', breaks);
    
    updateBreakList();
    clearBreakForm();
    updateDashboard();
    alert('Break saved successfully!');
});

function updateBreakList() {
    const list = document.getElementById('breakList');
    const breaks = getStorage('breaks');
    
    // Sort breaks by date (newest first)
    const sortedBreaks = breaks.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    // Show last 10 breaks
    const recentBreaks = sortedBreaks.slice(0, 10);
    
    list.innerHTML = recentBreaks.map(breakTime => `
        <li>
            ${new Date(breakTime.date).toLocaleDateString()} - ${breakTime.type} - ${breakTime.duration} minutes
            <button class="delete-btn" onclick="deleteBreak(${breakTime.id})">Delete</button>
        </li>
    `).join('');
}

function deleteBreak(id) {
    let breaks = getStorage('breaks');
    breaks = breaks.filter(breakTime => breakTime.id !== id);
    setStorage('breaks', breaks);
    updateBreakList();
    updateDashboard();
}

function clearBreakForm() {
    document.getElementById('breakDuration').value = '15';
    // Keep the date as is for adding multiple entries on same date
}

// Dashboard Functions
function updateDashboard() {
    const shifts = getStorage('shifts');
    const vacations = getStorage('vacations');
    const sickLeaves = getStorage('sickLeaves');
    
    // Today's NET hours (after break deduction)
    const todayShifts = shifts.filter(shift => shift.date === today);
    const todayNetTotal = todayShifts.reduce((sum, shift) => sum + parseFloat(shift.netHours), 0);
    const todayBreakTotal = todayShifts.reduce((sum, shift) => sum + parseFloat(shift.breakMinutes), 0);
    
    document.getElementById('todayHours').innerHTML = `
        <div class="hours-display">
            <div class="net-hours-dash">${todayNetTotal.toFixed(1)} hrs</div>
            ${todayBreakTotal > 0 ? `<div class="break-dash">(${todayBreakTotal} min break)</div>` : ''}
        </div>
    `;
    
    // Weekly NET hours (last 7 days)
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weeklyShifts = shifts.filter(shift => new Date(shift.date) >= weekAgo);
    const weeklyNetTotal = weeklyShifts.reduce((sum, shift) => sum + parseFloat(shift.netHours), 0);
    const weeklyBreakTotal = weeklyShifts.reduce((sum, shift) => sum + parseFloat(shift.breakMinutes), 0);
    
    document.getElementById('weeklyHours').innerHTML = `
        <div class="hours-display">
            <div class="net-hours-dash">${weeklyNetTotal.toFixed(1)} hrs</div>
            ${weeklyBreakTotal > 0 ? `<div class="break-dash">(${(weeklyBreakTotal/60).toFixed(1)} hrs break)</div>` : ''}
        </div>
    `;
    
    // Vacation days
    const totalVacationDays = vacations.reduce((sum, vacation) => {
        const start = new Date(vacation.start);
        const end = new Date(vacation.end);
        const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
        return sum + days;
    }, 0);
    document.getElementById('vacationDays').textContent = totalVacationDays;
    
    // Sick days
    const totalSickDays = sickLeaves.reduce((sum, sick) => sum + parseFloat(sick.duration), 0);
    document.getElementById('sickDays').textContent = totalSickDays.toFixed(1);
    
    // Upcoming time off
    const upcomingList = document.getElementById('upcomingList');
    const futureVacations = vacations.filter(vacation => new Date(vacation.start) >= new Date());
    
    if (futureVacations.length === 0) {
        upcomingList.innerHTML = '<li>No upcoming time off scheduled</li>';
    } else {
        upcomingList.innerHTML = futureVacations.map(vacation => `
            <li>
                ${new Date(vacation.start).toLocaleDateString()} - ${vacation.type}
            </li>
        `).join('');
    }
}

// Work Hours Chart
function updateWorkHoursChart() {
    const ctx = document.getElementById('hoursChart').getContext('2d');
    const shifts = getStorage('shifts');
    
    // Group NET hours by week
    const weeklyNetData = {};
    const weeklyTotalData = {};
    
    shifts.forEach(shift => {
        const date = new Date(shift.date);
        const weekNumber = getWeekNumber(date);
        const year = date.getFullYear();
        const key = `${year}-W${weekNumber.toString().padStart(2, '0')}`;
        
        if (!weeklyNetData[key]) {
            weeklyNetData[key] = 0;
            weeklyTotalData[key] = 0;
        }
        weeklyNetData[key] += parseFloat(shift.netHours);
        weeklyTotalData[key] += parseFloat(shift.totalHours);
    });
    
    // Sort weeks chronologically
    const labels = Object.keys(weeklyNetData).sort();
    const netData = labels.map(label => weeklyNetData[label]);
    const totalData = labels.map(label => weeklyTotalData[label]);
    
    if (hoursChart) {
        hoursChart.destroy();
    }
    
    hoursChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Net Working Hours',
                    data: netData,
                    backgroundColor: 'rgba(79, 70, 229, 0.8)',
                    borderColor: 'rgba(79, 70, 229, 1)',
                    borderWidth: 2,
                    borderRadius: 5
                },
                {
                    label: 'Total Hours',
                    data: totalData,
                    backgroundColor: 'rgba(226, 232, 240, 0.6)',
                    borderColor: 'rgba(148, 163, 184, 1)',
                    borderWidth: 1,
                    borderRadius: 5
                }
            ]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) {
                                label += ': ';
                            }
                            label += context.parsed.y.toFixed(1) + ' hours';
                            return label;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Hours'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Week'
                    }
                }
            }
        }
    });
    
    // Update stats (using NET hours)
    const thisWeekShifts = shifts.filter(shift => {
        const shiftDate = new Date(shift.date);
        const weekNumber = getWeekNumber(shiftDate);
        const currentWeekNumber = getWeekNumber(new Date());
        return weekNumber === currentWeekNumber && shiftDate.getFullYear() === new Date().getFullYear();
    });
    
    const thisWeekNetTotal = thisWeekShifts.reduce((sum, shift) => sum + parseFloat(shift.netHours), 0);
    
    const thisMonthShifts = shifts.filter(shift => {
        const shiftDate = new Date(shift.date);
        return shiftDate.getMonth() === new Date().getMonth() && 
               shiftDate.getFullYear() === new Date().getFullYear();
    });
    
    const thisMonthNetTotal = thisMonthShifts.reduce((sum, shift) => sum + parseFloat(shift.netHours), 0);
    
    const overtimeShifts = shifts.filter(shift => shift.type === 'overtime');
    const overtimeNetTotal = overtimeShifts.reduce((sum, shift) => sum + parseFloat(shift.netHours), 0);
    
    document.getElementById('weekHours').textContent = `${thisWeekNetTotal.toFixed(1)} hours`;
    document.getElementById('monthHours').textContent = `${thisMonthNetTotal.toFixed(1)} hours`;
    document.getElementById('overtimeHours').textContent = `${overtimeNetTotal.toFixed(1)} hours`;
}

function getWeekNumber(date) {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date - firstDayOfYear) / 86400000;
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
}

// Initialize everything when page loads
document.addEventListener('DOMContentLoaded', () => {
    updateShiftsTable();
    updateVacationList();
    updateSickLeaveList();
    updateBreakList();
    updateDashboard();
    updateWorkHoursChart();
    
    // Add CSS for better styling
    const style = document.createElement('style');
    style.textContent = `
        .shift-type {
            padding: 3px 8px;
            border-radius: 4px;
            font-size: 0.9rem;
            font-weight: bold;
        }
        .shift-type.regular { background: #dbeafe; color: #1e40af; }
        .shift-type.overtime { background: #fef3c7; color: #92400e; }
        .shift-type.night { background: #1e293b; color: white; }
        .shift-type.weekend { background: #f0f9ff; color: #0c4a6e; }
        
        .hours-details {
            display: flex;
            flex-direction: column;
            gap: 2px;
        }
        .break-info {
            font-size: 0.85rem;
            color: #64748b;
        }
        .net-hours {
            font-weight: bold;
            color: #059669;
        }
        
        .hours-display {
            display: flex;
            flex-direction: column;
            gap: 5px;
        }
        .net-hours-dash {
            font-size: 2.5rem;
            font-weight: bold;
        }
        .break-dash {
            font-size: 1rem;
            color: #64748b;
        }
        
        /* Quick Date Buttons */
        .quick-dates {
            display: flex;
            gap: 10px;
            margin-bottom: 15px;
            flex-wrap: wrap;
        }
        
        .date-btn {
            background: #f1f5f9;
            border: 1px solid #cbd5e1;
            padding: 8px 15px;
            border-radius: 8px;
            cursor: pointer;
            font-size: 0.9rem;
            transition: all 0.3s ease;
        }
        
        .date-btn:hover {
            background: #e2e8f0;
        }
        
        .date-btn.active {
            background: #4f46e5;
            color: white;
            border-color: #4f46e5;
        }
        
        /* Past Entry Info */
        .past-entry-note {
            background: #fef3c7;
            border-left: 4px solid #f59e0b;
            padding: 10px 15px;
            margin: 15px 0;
            border-radius: 5px;
            font-size: 0.9rem;
        }
        
        .past-entry-note i {
            color: #f59e0b;
            margin-right: 8px;
        }
    `;
    document.head.appendChild(style);
    
    // Add quick date buttons to the shift form
    addQuickDateButtons();
});

// Add quick date selection buttons
function addQuickDateButtons() {
    const shiftDateInput = document.getElementById('shiftDate');
    const formGroup = shiftDateInput.closest('.form-group');
    
    const quickDatesHTML = `
        <div class="quick-dates">
            <button type="button" class="date-btn" data-days="0">Today</button>
            <button type="button" class="date-btn active" data-days="1">Yesterday</button>
            <button type="button" class="date-btn" data-days="2">2 days ago</button>
            <button type="button" class="date-btn" data-days="3">3 days ago</button>
            <button type="button" class="date-btn" data-days="7">Last week</button>
        </div>
    `;
    
    formGroup.insertAdjacentHTML('beforebegin', quickDatesHTML);
    
    // Add event listeners for quick date buttons
    document.querySelectorAll('.date-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all buttons
            document.querySelectorAll('.date-btn').forEach(b => b.classList.remove('active'));
            // Add active class to clicked button
            btn.classList.add('active');
            
            // Calculate the date
            const daysAgo = parseInt(btn.dataset.days);
            const date = new Date();
            date.setDate(date.getDate() - daysAgo);
            const dateStr = date.toISOString().split('T')[0];
            
            // Set the date input
            shiftDateInput.value = dateStr;
            
            // Also update other date fields if they have today's date
            const otherDateFields = ['sickDate', 'breakDate'];
            otherDateFields.forEach(fieldId => {
                const field = document.getElementById(fieldId);
                if (field && field.value === today) {
                    field.value = dateStr;
                }
            });
        });
    });
}