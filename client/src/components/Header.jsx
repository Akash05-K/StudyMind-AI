import React from 'react';

const Header = () => {
    return (
        <header>
            <h1>StudyMind AI</h1>
            <nav>
                <ul>
                    <li><a href="/">Home</a></li>
                    <li><a href="/flashcards">Flashcards</a></li>
                    <li><a href="/quizzes">Quizzes</a></li>
                    <li><a href="/progress">Progress</a></li>
                </ul>
            </nav>
        </header>
    );
};

export default Header;