# InterviewSim
## Complete Product Requirements, Technical Architecture & Development Blueprint

**Project type:** AI-powered full-stack web application  
**Primary technologies:** Python, TypeScript, HTML, CSS  
**Frontend:** React  
**Backend:** FastAPI  
**AI:** LLM integration, speech recognition and text-to-speech  
**Visual experience:** Interactive 3D interviewer avatar  
**Database:** PostgreSQL  
**Development approach:** Modular, incremental development

---

# 1. Project Vision

InterviewSim is an AI-powered interview simulation platform designed to help students, graduates and job seekers prepare for real-world interviews.

Unlike conventional mock interview platforms that simply generate questions and provide generic feedback, InterviewSim creates an interactive interview environment.

The platform features a virtual interviewer that:

- Conducts conversational interviews.
- Asks technical and behavioural questions.
- Listens to spoken responses.
- Understands and evaluates candidate answers.
- Asks context-aware follow-up questions.
- Dynamically adjusts interview difficulty.
- Identifies conceptual weaknesses.
- Maintains a record of interview performance.
- Generates detailed evaluation reports.

The application should simulate the experience of sitting in front of an interviewer rather than interacting with an ordinary chatbot.

## 2. Target Users

1. College students preparing for placements.
2. Fresh graduates preparing for their first jobs.
3. Entry-level software developers.
4. Data analyst and data science candidates.
5. Experienced professionals preparing for job transitions.

The initial target audience should be students and entry-level candidates.

This keeps the initial question bank, evaluation criteria and interview scenarios manageable.

---

# 3. Core Product Features

## 3.1 Virtual AI Interviewer

The central feature of InterviewSim.

The application will feature an interactive 3D human avatar representing the interviewer.

### Avatar capabilities

- Natural-looking idle animation.
- Lip synchronization while speaking.
- Basic facial expressions.
- Blinking and head movement.
- Listening animation.
- Speaking animation.
- Thinking animation.
- Natural transitions between avatar states.

### Avatar states

| State | Behaviour |
|---|---|
| Idle | Subtle movement and blinking |
| Speaking | Lip movement and speech animation |
| Listening | Looks attentive towards candidate |
| Thinking | Brief thinking animation |
| Waiting | Maintains neutral expression |
| Greeting | Smiles and introduces interview |
| Ending | Gives closing remarks |

### Recommended implementation

Use a 3D VRM-compatible human avatar rendered through Three.js.

Suggested technologies:

- Three.js for 3D rendering.
- React Three Fiber for React integration.
- `@pixiv/three-vrm` for VRM avatar support.
- Animation clips for facial and body movements.
- Audio-driven lip synchronization.

Start with one professionally designed interviewer avatar.

Do not build a custom character-generation system initially.

The avatar is a presentation layer. The AI interview engine must remain independent of it.

## 3.2 Interview Configuration

Before starting an interview, candidates configure their session.

### Configuration parameters

**Job role**
- Python Developer
- Frontend Developer
- Backend Developer
- Full Stack Developer
- Data Analyst
- Data Scientist
- Machine Learning Engineer

**Experience level**
- Beginner
- Intermediate
- Advanced

**Interview category**
- Technical interview
- HR interview
- Behavioural interview
- Coding interview
- Mixed interview

**Difficulty**
- Easy
- Medium
- Hard
- Adaptive

**Duration**
- 10 minutes
- 20 minutes
- 30 minutes
- 45 minutes

**Topics**

For a Python Developer:
- Python fundamentals
- Object-oriented programming
- Data structures
- Algorithms
- SQL
- APIs
- Problem-solving

The configuration determines which question bank, evaluation rubric and interview strategy the system uses.

## 3.3 Intelligent Interview Engine

This is the most important engineering component.

The interviewer should not simply generate random questions.

It should maintain an understanding of the current interview session.

### Interview cycle

1. Select an appropriate question.
2. Present the question through the avatar.
3. Receive the candidate's answer.
4. Convert speech into text if voice mode is enabled.
5. Evaluate the answer.
6. Identify correct and missing concepts.
7. Determine whether clarification is necessary.
8. Select the next question.
9. Update the candidate's performance profile.

### Example interaction

**AI interviewer:**

Explain the difference between a Python list and a tuple.

**Candidate:**

A list is mutable, whereas a tuple is immutable.

**AI interviewer:**

Correct. Can you explain what happens if you attempt to modify an element inside a tuple?

**Candidate:**

It gives an error because tuples cannot be modified.

**AI interviewer:**

Correct. Now consider a tuple containing a list. Can the list inside that tuple be modified?

This is an example of intelligent follow-up questioning.

The system should assess conceptual understanding rather than merely matching exact keywords.

## 3.4 Adaptive Difficulty Engine

The platform should adjust its questions according to demonstrated understanding.

### Example difficulty progression

| Candidate performance | Next action |
|---|---|
| Strong understanding | Increase complexity |
| Mostly correct | Ask a deeper question |
| Partially correct | Test the missing concept |
| Incorrect answer | Ask a simpler diagnostic question |
| Unable to answer | Move on or provide a hint, depending on interview mode |

The engine should maintain a topic-level knowledge profile.

Example:

- Python fundamentals: Strong
- SQL: Moderate
- Data structures: Weak
- Problem-solving: Moderate

This profile should influence future question selection.

Importantly, difficulty should not be determined by one answer alone. Use accumulated evidence from several questions.

## 3.5 Voice Interaction

Voice interaction is essential to creating a realistic interview experience.

### Input

The candidate speaks through a microphone.

The system:
1. Captures microphone audio.
2. Detects when the candidate has finished speaking.
3. Transcribes the response.
4. Sends the transcript to the interview engine.

### Output

The interviewer generates a response and converts it into speech.

The avatar then speaks the generated response.

### Recommended technologies

- Browser Media APIs for microphone access.
- Web Speech API for an initial browser-based prototype.
- Whisper-compatible speech-to-text service for more reliable transcription.
- Text-to-speech API for natural voice generation.
- Web Audio API for audio playback and lip synchronization.

Provide text input as a fallback.

The interview must remain usable when microphone access is unavailable.

## 3.6 Interview Evaluation System

Every answer should be evaluated using a defined rubric.

### Evaluation dimensions

1. Technical correctness.
2. Conceptual understanding.
3. Completeness.
4. Logical reasoning.
5. Practical application.
6. Communication clarity.

Each question should have its own expected concepts and evaluation criteria.

Example question:

"What is the difference between a stack and a queue?"

Expected concepts:
- Stack follows LIFO.
- Queue follows FIFO.
- Difference in insertion and removal behaviour.
- Appropriate real-world examples.

The evaluation system should determine:

- Which concepts were correctly explained.
- Which concepts were missing.
- Whether the explanation contained technical inaccuracies.
- Whether the answer demonstrated genuine understanding.

### Important evaluation rule

Do not ask an LLM to invent a score without constraints.

Use structured evaluation outputs and predefined rubrics.

The AI should return:

- Score.
- Correct concepts.
- Missing concepts.
- Incorrect claims.
- Supporting evidence from the candidate's answer.
- Suggested follow-up question.

Scoring should be calibrated against reference answers and tested with multiple acceptable explanations.

## 3.7 Interview Reports

After the session, generate a detailed report.

### Report sections

**Overall performance**
- Total score.
- Interview completion.
- Performance summary.

**Technical performance**
- Correctness.
- Conceptual understanding.
- Problem-solving.

**Communication**
- Clarity.
- Explanation structure.
- Ability to communicate technical ideas.

**Topic-wise analysis**
- Strong topics.
- Weak topics.
- Concepts requiring revision.

**Answer-level feedback**
- Original question.
- Candidate response.
- Evaluation.
- Suggested improved answer.

**Recommended practice**
- Topics to revisit.
- Suggested exercises.
- Recommended follow-up interviews.

Scores should be presented as practice feedback, not as scientifically validated predictions of hiring success.

## 3.8 Interview History and Progress Tracking

Store previous interview sessions.

Users should be able to:

- Review completed interviews.
- Compare performance over time.
- Identify recurring weaknesses.
- Track improvements by topic.
- Repeat previous interview categories.

A dashboard should display performance trends and topic-level progress.

---

# 4. User Interface Design

The application should have a modern, professional SaaS interface.

## 4.1 Landing Page

Elements:

- InterviewSim branding.
- Product introduction.
- Start interview button.
- Feature overview.
- Supported interview categories.
- Sign-in and registration.

## 4.2 User Dashboard

Elements:

- Welcome section.
- Start new interview.
- Recent interviews.
- Overall progress.
- Topic-wise performance.
- Recommended practice.
- Interview history.

## 4.3 Interview Setup Screen

Elements:

- Job role selection.
- Experience selection.
- Interview type.
- Difficulty.
- Duration.
- Topic selection.
- Voice or text mode.

## 4.4 Live Interview Screen

This should be the most carefully designed interface.

Recommended layout:

**Main area**
- Large 3D interviewer avatar.
- Avatar speaking/listening states.
- Interviewer name and role.

**Candidate interaction area**
- Microphone button.
- Text answer input.
- Live transcription.
- Submit response button.

**Side panel**
- Interview timer.
- Current question number.
- Interview progress.
- Selected interview category.

The interface should feel like a professional video-call application.

Avoid excessive charts and unnecessary visual elements during the actual interview.

## 4.5 Evaluation Screen

Elements:

- Overall performance.
- Score breakdown.
- Topic analysis.
- Question-by-question feedback.
- Suggested improvements.
- Retry interview button.

---

# 5. Technical Architecture

## 5.1 Recommended Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| TypeScript | Application logic |
| React | Frontend framework |
| HTML5 | Application structure |
| CSS | Styling and layouts |
| Tailwind CSS | UI styling |
| Three.js | 3D rendering |
| React Three Fiber | React-based 3D integration |
| Zustand | Frontend state management |
| Recharts | Performance visualizations |

### Backend

| Technology | Purpose |
|---|---|
| Python | Main backend language |
| FastAPI | REST API |
| Pydantic | Data validation |
| SQLAlchemy | Database ORM |
| WebSockets | Real-time communication |

### Artificial Intelligence

| Technology | Purpose |
|---|---|
| LLM API through OpenRouter | Question generation and evaluation |
| Speech-to-text | Candidate transcription |
| Text-to-speech | Interviewer voice |
| Structured JSON outputs | Consistent AI responses |
| Optional embeddings | Question retrieval and topic matching |

### Database

PostgreSQL should store:

- User accounts.
- Interview configurations.
- Questions.
- Interview sessions.
- Candidate responses.
- Evaluation results.
- Performance history.

### Development and deployment

- VS Code.
- Git and GitHub.
- Docker.
- Environment variables.
- Automated testing.
- Cloud deployment.

---

# 6. System Architecture

The application should use a modular architecture.

### Overall request flow

1. React frontend receives user interaction.
2. FastAPI handles the request.
3. Interview engine retrieves session context.
4. AI service evaluates or generates content.
5. Adaptive engine selects the next action.
6. Database stores the result.
7. Frontend receives the response.
8. Avatar speaks the response and updates its animation.

### Important architectural separation

Keep these components independent:

- Interview management.
- Question generation.
- Answer evaluation.
- Adaptive difficulty.
- Speech processing.
- Avatar rendering.
- Report generation.

The avatar should never be responsible for deciding what question to ask.

The interview engine decides what happens; the avatar communicates it.

---

# 7. Backend Module Structure

Suggested Python project structure:

```text
backend/
|
├── app/
│   ├── main.py
│   |
│   ├── api/
│   │   ├── auth.py
│   │   ├── interviews.py
│   │   ├── questions.py
│   │   ├── responses.py
│   │   └── reports.py
│   |
│   ├── core/
│   │   ├── config.py
│   │   └── security.py
│   |
│   ├── services/
│   │   ├── llm_service.py
│   │   ├── speech_service.py
│   │   ├── tts_service.py
│   │   └── report_service.py
│   |
│   ├── engine/
│   │   ├── interview_engine.py
│   │   ├── question_engine.py
│   │   ├── evaluation_engine.py
│   │   └── adaptive_engine.py
│   |
│   ├── models/
│   ├── schemas/
│   ├── database/
│   └── utils/
|
├── tests/
├── requirements.txt
├── Dockerfile
└── .env.example
```

---

# 8. Frontend Structure

Suggested React and TypeScript project structure:

```text
frontend/
|
├── src/
│   ├── components/
│   │   ├── Avatar/
│   │   ├── Interview/
│   │   ├── Dashboard/
│   │   ├── Charts/
│   │   └── UI/
│   |
│   ├── pages/
│   │   ├── Home.tsx
│   │   ├── Dashboard.tsx
│   │   ├── InterviewSetup.tsx
│   │   ├── LiveInterview.tsx
│   │   └── InterviewReport.tsx
│   |
│   ├── hooks/
│   ├── services/
│   ├── stores/
│   ├── types/
│   ├── utils/
│   └── App.tsx
|
├── public/
│   └── avatars/
|
└── package.json
```

---

# 9. Database Design

Recommended initial database tables:

### Users

- user_id
- name
- email
- password_hash
- created_at

### InterviewSessions

- session_id
- user_id
- job_role
- interview_type
- difficulty
- duration
- status
- started_at
- completed_at

### Questions

- question_id
- category
- topic
- difficulty
- question_text
- expected_concepts
- evaluation_rubric

### Responses

- response_id
- session_id
- question_id
- response_text
- response_transcript
- created_at

### Evaluations

- evaluation_id
- response_id
- correctness_score
- understanding_score
- completeness_score
- reasoning_score
- feedback
- missing_concepts

### PerformanceHistory

- record_id
- user_id
- topic
- score
- session_id
- recorded_at

The schema can evolve as additional features are introduced.

---

# 10. API Design

Suggested REST API endpoints:

### Authentication

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Interviews

- `POST /api/interviews`
- `GET /api/interviews`
- `GET /api/interviews/{session_id}`
- `POST /api/interviews/{session_id}/start`
- `POST /api/interviews/{session_id}/end`

### Questions and responses

- `GET /api/interviews/{session_id}/current-question`
- `POST /api/interviews/{session_id}/responses`
- `GET /api/interviews/{session_id}/responses`

### Evaluation

- `POST /api/responses/{response_id}/evaluate`
- `GET /api/responses/{response_id}/evaluation`

### Reports

- `GET /api/interviews/{session_id}/report`
- `GET /api/users/me/performance`

WebSockets can later handle real-time interview events and streaming interactions.

---

# 11. The AI Interviewer's Intelligence

The AI should operate through a controlled sequence of decisions.

### Step 1: Question generation

Generate questions based on:

- Selected job role.
- Experience level.
- Interview category.
- Topic.
- Difficulty.

### Step 2: Answer evaluation

Evaluate the answer against:

- Expected concepts.
- Technical correctness.
- Explanation quality.
- Reference examples.
- Evaluation rubric.

### Step 3: Adaptive decision

Determine whether to:

- Increase difficulty.
- Ask a follow-up.
- Clarify a concept.
- Move to another topic.
- End the interview.

### Step 4: Response generation

Generate a natural interviewer response.

### Step 5: State update

Update the session's question history and topic-level performance.

### Structured AI response

Every evaluation should return a predictable structure similar to:

```json
{
  "score": 8,
  "correct_concepts": [
    "List mutability",
    "Tuple immutability"
  ],
  "missing_concepts": [
    "Nested mutable objects"
  ],
  "incorrect_claims": [],
  "understanding_level": "good",
  "next_action": "follow_up",
  "follow_up_question": "Can a list inside a tuple be modified?"
}
```

This is an illustrative output format, not a fixed scoring standard.

The backend must validate the response before using it.

---

# 12. Avatar Implementation Strategy

The avatar is a major visual differentiator, but it should be introduced progressively.

### Phase 1: Static 3D avatar

- Load a VRM-compatible character.
- Render it in the interview interface.
- Add idle animations.
- Add camera positioning and lighting.

### Phase 2: Speaking avatar

- Integrate text-to-speech.
- Play the generated audio.
- Synchronize mouth movement with audio.
- Add speaking animations.

### Phase 3: Interactive avatar

- Add listening animation.
- Add thinking animation.
- Add blinking and head movement.
- Add transitions between avatar states.

### Phase 4: Conversational experience

- Integrate microphone input.
- Add transcription.
- Connect transcription to the interview engine.
- Make the avatar respond conversationally.

A simple audio-driven mouth animation is sufficient initially. Accurate phoneme-level lip synchronization can be added later.

---

# 13. Development Roadmap

Do not build everything simultaneously.

The project should be developed in milestones.

## Milestone 1 — Foundation

**Goal:** Establish the application architecture.

Tasks:
- Create GitHub repository.
- Set up React and TypeScript.
- Set up Python and FastAPI.
- Establish frontend-backend communication.
- Configure PostgreSQL.
- Create basic application UI.

Deliverable: A working full-stack application.

## Milestone 2 — Interview Engine

**Goal:** Make the application conduct interviews.

Tasks:
- Implement interview configuration.
- Build initial question bank.
- Integrate LLM API.
- Generate interview questions.
- Accept candidate answers.
- Maintain session context.
- Store questions and responses.

Deliverable: A working text-based AI interview.

## Milestone 3 — Evaluation and Adaptation

**Goal:** Make the interviewer intelligent.

Tasks:
- Create evaluation rubrics.
- Implement structured answer evaluation.
- Identify missing concepts.
- Implement follow-up questions.
- Implement adaptive difficulty.
- Track topic-level performance.

Deliverable: An adaptive interview engine.

## Milestone 4 — Avatar Integration

**Goal:** Introduce the virtual interviewer.

Tasks:
- Load 3D avatar.
- Implement idle animation.
- Add speaking and listening states.
- Integrate TTS.
- Implement basic lip synchronization.
- Connect avatar responses to interview engine.

Deliverable: A talking virtual interviewer.

## Milestone 5 — Voice Interaction

**Goal:** Enable natural spoken interviews.

Tasks:
- Implement microphone capture.
- Integrate speech recognition.
- Implement transcription.
- Handle pauses and recording errors.
- Connect voice responses to evaluation engine.
- Add text-input fallback.

Deliverable: Two-way voice interview experience.

## Milestone 6 — Dashboard and Analytics

**Goal:** Turn the system into a complete product.

Tasks:
- Create user dashboard.
- Build interview history.
- Generate evaluation reports.
- Add performance charts.
- Track improvement over time.
- Add recommended practice.

Deliverable: Complete InterviewSim application.

## Milestone 7 — Testing and Deployment

**Goal:** Prepare the product for public demonstration.

Tasks:
- Test interview workflows.
- Test evaluation consistency.
- Test invalid AI responses.
- Test microphone permissions.
- Test network failures.
- Secure API keys.
- Implement authentication and authorization.
- Deploy frontend, backend and database.
- Document installation and usage.

Deliverable: Publicly accessible portfolio project.

---

# 14. Testing Strategy

Testing is particularly important because AI-generated evaluation can be inconsistent.

### Backend testing

- API endpoint tests.
- Database operation tests.
- Session management tests.
- Evaluation schema validation.
- Adaptive engine tests.

### AI testing

Create a test dataset containing:

- Correct answers.
- Partially correct answers.
- Incorrect answers.
- Answers with alternative explanations.
- Answers containing irrelevant information.
- Answers that are technically correct but poorly explained.

Evaluate whether the system scores these consistently.

### Frontend testing

- Avatar loading.
- Interview setup.
- Microphone permissions.
- Voice playback.
- Interview state transitions.
- Report rendering.

### Integration testing

Verify that:

- Questions are generated correctly.
- Answers are saved.
- Evaluation results reach the frontend.
- The avatar speaks the correct response.
- Interview state survives page refreshes or reconnects.

---

# 15. Security and Privacy

The platform will process voice recordings and potentially personal information.

Important requirements:

- Store API keys exclusively on the backend.
- Hash user passwords.
- Authenticate protected API requests.
- Validate all user inputs.
- Prevent users from accessing other users' sessions.
- Limit AI API usage.
- Avoid storing raw audio by default.
- Obtain permission before recording.
- Allow users to delete their interview history.
- Clearly disclose third-party AI and speech-processing services.

Do not use facial emotion recognition to determine interview performance.

A candidate's facial expression is not reliable evidence of their technical knowledge.

---

# 16. Cost and Infrastructure Strategy

The first version should be developed with a cost-conscious architecture.

### Recommended approach

- React and TypeScript: Free.
- FastAPI: Free.
- PostgreSQL: Free locally.
- Three.js: Free.
- VRM avatar assets: Use appropriately licensed assets.
- GitHub: Free for the initial workflow.
- OpenRouter: Use an available free model where suitable.
- Browser speech APIs: Use where supported.
- External TTS and speech services: Introduce only when needed.

Important: Free AI models can have usage limits, inconsistent availability and variable structured-output support.

Do not make the architecture dependent on one model provider.

Keep LLM, speech recognition and TTS behind separate service interfaces so they can be replaced.

Your local development machine should be sufficient for the initial application. You do not need to train your own language model or run a large model locally.

---

# 17. What Makes InterviewSim Technically Valuable?

The project demonstrates several engineering disciplines:

| Skill | Demonstrated through |
|---|---|
| Python | Backend and AI processing |
| TypeScript | Frontend application |
| React | Interactive interfaces |
| SQL | Relational database design |
| AI integration | Interview intelligence |
| NLP | Response evaluation |
| Data analysis | Candidate performance |
| State management | Interview session flow |
| 3D development | Interactive avatar |
| API development | Frontend-backend integration |
| Software testing | Evaluation and application reliability |
| System design | Modular architecture |

The strongest technical contribution should be the adaptive interview engine, not merely the integration of an LLM API.

---

# 18. Features to Exclude from the First Version

Avoid scope creep.

Do not initially build:

- Multiple interviewer avatars.
- Custom avatar generation.
- Realistic human facial animation.
- Video recording and analysis.
- Emotion detection.
- Multiplayer interviews.
- Company recruitment integrations.
- Resume parsing.
- A massive question database.
- Real-time multi-agent systems.

These features increase complexity without proving that the central product works.

---

# 19. Definition of a Successful MVP

The first complete version should satisfy these conditions:

1. A user can configure an interview.
2. An AI interviewer can conduct a multi-question interview.
3. A user can respond through text.
4. The system evaluates responses using defined rubrics.
5. Follow-up questions depend on previous responses.
6. Difficulty can change during the interview.
7. Results are stored in a database.
8. A detailed report is generated.
9. A 3D avatar can speak the interviewer's responses.
10. The application has a usable, responsive frontend.

Voice input can follow immediately after this milestone.

---

# 20. Final Product Direction

InterviewSim should eventually feel like a combination of:

- A professional video interview.
- An intelligent technical interviewer.
- A personalised learning and assessment system.
- A performance analytics platform.

Its defining feature should be the ability to understand a candidate's demonstrated knowledge and adapt the interview accordingly.

**The avatar makes the experience engaging. The interview engine makes the product valuable. The evaluation system makes it credible.**

That is the foundation on which the entire application should be built.

---

## Recommended First Development Target

Build a working text-based interview engine before integrating the 3D avatar.

The first demonstration should show a candidate answering a Python question, receiving a context-aware follow-up, and getting evaluated based on a predefined rubric.

Once that works reliably, integrate the avatar and voice.

This approach minimizes wasted development effort and ensures that the visual experience is built around a functioning product rather than the other way around.
