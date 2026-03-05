Authentication System – AI Personalized News Platform
Overview

This repository contains a full functional authentication system developed for an AI-powered personalized news recommendation platform focused on Algerian news sources.

The authentication module manages user registration, login, and interest selection, which are essential for delivering personalized news recommendations.

The goal of the broader platform is to transform chaotic and repetitive news streams from social media and trusted sources into a structured, relevant, and intelligent news feed tailored to each user.

After authentication, users select their preferred categories so the system can recommend relevant news articles, reports, and updates.

This module is built using Next.js and provides the core user management layer for the system.

Project Context

The authentication system is part of a larger project that:

Collects news from Algerian social media and trusted news sources

Cleans and processes the data

Removes duplicate articles

Uses Natural Language Processing (NLP) for classification

Recommends news based on user interests

This repository focuses specifically on user access and preference initialization.

Features
User Authentication

User Sign Up

User Login

Session handling

User Personalization

After creating an account, users can select the categories they are interested in.

Available categories include:

Politics

Economy

Technology

Science

Sports

Culture

Health

Education

Environment

Entertainment

World News

Users can also add custom categories to personalize their news feed further.

User Flow

User visits the platform

Sign Up or Login

Select preferred categories

The system stores the user preferences

The recommendation engine uses these preferences to deliver personalized news

Tech Stack

Frontend & App Framework: Next.js

Language: TypeScript

Styling: CSS / Tailwind

State & Storage: Local Storage (for prototype version)

Project Structure
app/            Application routes and pages
components/     Reusable UI components
hooks/          Custom React hooks
lib/            Utility functions
public/         Static assets
styles/         Global styling
Getting Started
1. Clone the repository
git clone https://github.com/your-username/authentication-system.git
2. Install dependencies
npm install

or

pnpm install
3. Run the development server
npm run dev

Then open:

http://localhost:3000
Future Improvements

Database integration (PostgreSQL / MongoDB)

Secure authentication (JWT / OAuth)

Password encryption

Integration with the AI news recommendation engine

User profile management

Purpose

This module is designed as the entry point of the intelligent news recommendation system, ensuring that each user receives relevant, personalized, and structured news content.
