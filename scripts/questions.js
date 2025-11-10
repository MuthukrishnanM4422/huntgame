// riddles.js - 60 CLEAN RIDDLES AND BRAIN TEASERS (20 SECONDS EACH)

const riddlesAndBrainTeasers = [
    {
        text: "I keep rising higher and higher every year, but no matter what, I never come back down again. What am I?",
        options: ["Smoke", "Balloon", "Age", "Heat"],
        correctAnswer: 2,
        timeLimit: 20
    },
    {
        text: "I've got two hands that never rest, I tick all day but never clap or text. What am I?",
        options: ["Robot", "Clock", "Fan", "Chair"],
        correctAnswer: 1,
        timeLimit: 20
    },
    {
        text: "My brain's overloaded, my cookies are too many, I keep freezing during work hours. Why did I go to therapy?",
        options: ["Too many cookies", "Lost its mouse", "Had no memory", "Couldn't connect"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "The more I dry your face and hands, the wetter I get myself. What am I?",
        options: ["Towel", "Sponge", "Soap", "Ice"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I'm filled with numbers and problems galore — students sigh when they see my cover. Why am I always sad?",
        options: ["Too many problems", "Lost its solution", "Couldn't divide", "Got replaced by a calculator"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "It's a drink you can't sip, and the more of it you have, the harder it gets to swallow. What kind of tea am I?",
        options: ["Honesty", "Green tea", "Iced tea", "Reality"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I travel all around the world, yet I never move from my corner. Who am I?",
        options: ["Stamp", "Shadow", "Compass", "Cloud"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I'm always running, but I never take a single step. Some days I'm clear, other days I drip. What am I?",
        options: ["River", "Clock", "Nose", "Fan"],
        correctAnswer: 2,
        timeLimit: 20
    },
    {
        text: "I charge, I ring, I scroll all day — but I wanted to learn more, so I went to class. Why did I go to school?",
        options: ["To get smarter", "To find Wi-Fi", "To charge up", "To meet Siri"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I grow tall in fields, covered in green, but though I have ears, I can't hear a thing. What am I?",
        options: ["Corn", "Pillow", "Chair", "Robot"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "You can catch me with ease, but you'll never throw me back. What am I?",
        options: ["Cold", "Ball", "Fish", "Butterfly"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "The more you take away from me, the larger I become. What could I be?",
        options: ["Hole", "Cloud", "Balloon", "Shadow"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I cracked a joke at my phone — now it's been thinking for five minutes straight. What's wrong with it?",
        options: ["Bad connection", "Still processing the joke", "Out of memory", "Needs update"],
        correctAnswer: 1,
        timeLimit: 20
    },
    {
        text: "I'm full of stories, but I never tell one aloud. People visit me for quiet adventures. What building am I?",
        options: ["Library", "Tower", "Hospital", "School"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I was just hanging on a wall when suddenly, I was accused of a crime. Why did I end up in jail?",
        options: ["I was framed", "Was too negative", "Got developed wrong", "Lost its color"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I stand tall when I'm new, but the more I shine, the shorter I become. What am I?",
        options: ["Pencil", "Candle", "Battery", "Matchstick"],
        correctAnswer: 1,
        timeLimit: 20
    },
    {
        text: "You can hold me in your hand, though I'm a tree. What kind of tree am I?",
        options: ["Palm", "Oak", "Mini tree", "Mango"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "My windows were open, but I didn't close them in time. That's why I'm freezing! What am I?",
        options: ["Computer", "Fan", "Phone", "Fridge"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I'm full of keys, yet I can't unlock your door or open your fridge. What am I?",
        options: ["Keyboard", "Piano", "Keychain", "Door"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I love making presentations, but lately, I've been looking for a new career. Why did I apply for a job?",
        options: ["I wanted a new slide in life", "I lost my purpose", "I needed data", "I wanted to impress Excel"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "The more you try to silence me, the louder I get. What am I?",
        options: ["Echo", "Baby", "Friend", "Zoom meeting"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I roll on four wheels, and I'm surrounded by flies all day. What am I?",
        options: ["Garbage truck", "Drone", "Taxi", "Airplane"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I have many keys and make beautiful sounds, but I can't open your house. What am I?",
        options: ["Piano", "Keyboard", "Keychain", "Safe"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "You can't walk into me — I have no doors or windows, yet I'm still a room. What am I?",
        options: ["Mushroom", "Classroom", "Darkroom", "Bathroom"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I can fill an entire room without taking up any space. What am I?",
        options: ["Light", "Air", "Sound", "Gas"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I appear once in every minute, twice in every moment, but never in a thousand years. Who am I?",
        options: ["Letter M", "Time", "Hour", "Second"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I go up and down every month, and people complain about me constantly. What am I?",
        options: ["Internet bill", "Elevator", "Seesaw", "Stock market"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I protect your secrets but never have any of my own. What am I?",
        options: ["Wi-Fi", "Bank", "Door", "Safe"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "The more you use me, the sharper I get. What am I?",
        options: ["Brain", "Knife", "Scissors", "Axe"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I caught a chill from too many open tabs — now I'm wearing a jacket. What am I?",
        options: ["Laptop", "Tablet", "Phone", "Robot"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I'm taken before you get me. What am I?",
        options: ["Photo", "Promise", "Appointment", "Exam"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I was sitting quietly when someone stole my mug. Why did I call the police?",
        options: ["I got mugged", "Too bitter", "Lost my filter", "Burned myself"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "You can't use me unless I'm broken. What am I?",
        options: ["Egg", "Code", "Bottle", "Pencil"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "You can break me without even touching me. What am I?",
        options: ["Promise", "Heart", "Glass", "Egg"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "You can't see me, but I'm always ahead of you. What am I?",
        options: ["The future", "The boss", "The to-do list", "The weekend"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I spin all day and have plenty of followers, but I never step outside. What am I?",
        options: ["Ceiling fan", "Influencer", "Cat", "Ghost"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I was so embarrassed at the salad bar, I turned red. Who am I?",
        options: ["Tomato", "Strawberry", "Carrot", "Pepper"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I know everything, answer every question, but I never went to school. Who am I?",
        options: ["Google", "AI", "Book", "Brain"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I'm a simple invention that lets you see straight through a wall. What am I?",
        options: ["Window", "Mirror", "Camera", "Lens"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I broke up with the paper because I found someone more write for me. Who am I?",
        options: ["Pen", "Eraser", "Notebook", "Pencil"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I keep running, though I have no feet. What am I?",
        options: ["River", "Fan", "Engine", "Cable"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I've got one eye that never blinks and never sees. What am I?",
        options: ["Needle", "Cyclops", "Storm", "Potato"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "The more I eat, the bigger I grow. But if I drink, I die. What am I?",
        options: ["Fire", "Sponge", "Balloon", "Cat"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "You talk to me, and I always reply, but I never start the conversation. What am I?",
        options: ["Echo", "Parrot", "Radio", "Wall"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I got arrested because of too many charges. Who am I?",
        options: ["Credit card", "Battery", "Phone", "Thief"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I'm full of holes, but somehow, I can still hold water. What am I?",
        options: ["Sponge", "Net", "Bucket", "Cup"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I've got a face that never smiles and hands that never wave. What am I?",
        options: ["Clock", "Rock", "Moon", "Mirror"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "You put me on things, and I always stay wet until I dry. What am I?",
        options: ["Paint", "Raincoat", "Water jacket", "Foam"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I fill your mind but never your belly. What am I?",
        options: ["Knowledge", "Dreams", "Noise", "Ice cream"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I'm orange and make a sound just like a parrot. What am I?",
        options: ["Carrot", "Pumpkin", "Trumpet", "Orange"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I stay still, but I circle your yard completely. What am I?",
        options: ["Fence", "Dog", "Hose", "Lawn mower"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I'm a key that can't open a single door. What kind am I?",
        options: ["Monkey", "Skeleton key", "House key", "Turkey"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "My bottom is at the top — strange but true. What am I?",
        options: ["Leg", "Bottle", "Chair", "Pillow"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I'm on your desk, your phone, and maybe in your mind. What am I?",
        options: ["App", "Note", "Virus", "Reminder"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I fill your inbox with junk, and you delete me every morning. What am I?",
        options: ["Spam", "Virus", "Notifications", "Calendar invites"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I've got teeth but never bite. What am I?",
        options: ["Comb", "Brush", "Zipper", "Fork"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I never stop talking, but I never listen either. What am I?",
        options: ["Chatbot", "Politician", "TV", "Parrot"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I put my money in the blender this morning. Why did I do that?",
        options: ["I wanted liquid assets", "I was hungry", "I wanted to mix it up", "I lost my mind"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "I can be served on a court but never eaten. What am I?",
        options: ["Tennis ball", "Soup", "Plate", "Cake"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        text: "My calendar's packed, my apps are overloaded — no wonder I needed a vacation. Who am I?",
        options: ["Smartphone", "Employee", "Laptop", "Battery"],
        correctAnswer: 0,
        timeLimit: 20
    }
];

// Function to load riddles into the admin interface
function loadRiddlesAndBrainTeasers() {
    if (typeof admin !== 'undefined' && admin.currentGame) {
        // Clear existing questions
        admin.questions = [];
        
        // Add all riddles
        riddlesAndBrainTeasers.forEach((question, index) => {
            admin.questions.push({
                id: 'riddle_' + Date.now() + '_' + index,
                text: question.text,
                options: question.options,
                correctAnswer: question.correctAnswer,
                timeLimit: question.timeLimit,
                added: Date.now()
            });
        });
        
        // Update Firebase
        window.sharedStorage.updateData(`games/${admin.currentGame.pin}`, {
            questions: admin.questions
        });
        
        // Update display
        admin.updateQuestionsDisplay();
        
        alert(`✅ Loaded ${riddlesAndBrainTeasers.length} riddles and brain teasers! (20 seconds each)`);
        console.log(`🧩 Loaded ${riddlesAndBrainTeasers.length} riddles with 20-second timers`);
    } else {
        alert('Please create a game first before loading riddles.');
    }
}

// Alias function for backward compatibility
function loadPredefinedQuestions() {
    loadRiddlesAndBrainTeasers();
}

// Make functions globally available
window.loadRiddlesAndBrainTeasers = loadRiddlesAndBrainTeasers;
window.loadPredefinedQuestions = loadPredefinedQuestions;