import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "dotenv";

config();

const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    log: process.env.NODE_ENV === "development" ? ["query", "info", "warn", "error"] : ["error"],
});

async function main() {
  console.log("🌱 Seeding started...");

  // 1. TRACKS
  const frontendTrack = await prisma.track.create({
    data: {
      title: "Frontend",
      description: "Frontend Development Track - Master React, Next.js, and modern web technologies",
    },
  });

  const backendTrack = await prisma.track.create({
    data: {
      title: "Backend",
      description: "Backend Development Track - Build APIs with Node.js, Express, and Go",
    },
  });

  const devopsTrack = await prisma.track.create({
    data: {
      title: "DevOps",
      description: "DevOps Engineering Track - Learn deployment, CI/CD, and infrastructure",
    },
  });

  const aiTrack = await prisma.track.create({
    data: {
      title: "AI",
      description: "Artificial Intelligence Track - Machine Learning and AI development",
    },
  });

  // TECH STACK TEMPLATES
  const techStackTemplates = [
    // Frontend Templates
    {
      name: "React Modern Stack",
      department: "FRONTEND",
      technologies: ["React", "TypeScript", "Next.js", "Tailwind CSS", "Vite"],
      description: "Modern React development with TypeScript and Next.js",
      isActive: true,
    },
    {
      name: "Vue.js Ecosystem",
      department: "FRONTEND", 
      technologies: ["Vue.js", "TypeScript", "Nuxt.js", "Pinia", "Vuetify"],
      description: "Complete Vue.js development ecosystem",
      isActive: true,
    },
    {
      name: "Angular Enterprise",
      department: "FRONTEND",
      technologies: ["Angular", "TypeScript", "RxJS", "NgRx", "Angular Material"],
      description: "Enterprise-grade Angular applications",
      isActive: true,
    },
    
    // Backend Templates
    {
      name: "Node.js Express Stack",
      department: "BACKEND",
      technologies: ["Node.js", "Express.js", "TypeScript", "Prisma", "PostgreSQL"],
      description: "Scalable Node.js backend with Express and PostgreSQL",
      isActive: true,
    },
    {
      name: "Python Django Stack",
      department: "BACKEND",
      technologies: ["Python", "Django", "PostgreSQL", "Redis", "Celery"],
      description: "Full-stack Python web development with Django",
      isActive: true,
    },
    {
      name: "Go Microservices",
      department: "BACKEND",
      technologies: ["Go", "Gin", "gRPC", "Docker", "Kubernetes"],
      description: "High-performance microservices with Go",
      isActive: true,
    },
    
    // DevOps Templates
    {
      name: "AWS Cloud Native",
      department: "DEVOPS",
      technologies: ["AWS", "Docker", "Kubernetes", "Terraform", "GitHub Actions"],
      description: "Complete AWS cloud infrastructure setup",
      isActive: true,
    },
    {
      name: "Azure DevOps",
      department: "DEVOPS",
      technologies: ["Azure", "Docker", "AKS", "Azure DevOps", "Bicep"],
      description: "Microsoft Azure DevOps pipeline and infrastructure",
      isActive: true,
    },
    {
      name: "Google Cloud Platform",
      department: "DEVOPS",
      technologies: ["GCP", "Docker", "GKE", "Cloud Build", "Terraform"],
      description: "Google Cloud Platform deployment and management",
      isActive: true,
    },
    
    // AI Templates
    {
      name: "Python ML Stack",
      department: "AI",
      technologies: ["Python", "TensorFlow", "Scikit-learn", "Pandas", "Jupyter"],
      description: "Machine learning with Python and TensorFlow",
      isActive: true,
    },
    {
      name: "Deep Learning PyTorch",
      department: "AI",
      technologies: ["Python", "PyTorch", "FastAPI", "Docker", "CUDA"],
      description: "Deep learning development with PyTorch ecosystem",
      isActive: true,
    },
    {
      name: "MLOps Pipeline",
      department: "AI",
      technologies: ["Python", "MLflow", "Kubeflow", "Docker", "Kubernetes"],
      description: "Complete MLOps pipeline for model deployment",
      isActive: true,
    },
  ];

  await Promise.all(
    techStackTemplates.map(template =>
      prisma.techStackTemplate.create({ data: template })
    )
  );

  // 2. FRONTEND TRACK MODULES & TASKS
  const frontendModules = [
    {
      title: "HTML & CSS Fundamentals",
      order: 1,
      trackId: frontendTrack.id,
      tasks: {
        create: [
          {
            title: "Build Semantic HTML Structure",
            description: "Create a well-structured HTML5 page with proper semantic tags",
            order: 1,
            isLocked: false,
          },
          {
            title: "Style with Modern CSS",
            description: "Apply CSS Grid, Flexbox, and responsive design principles",
            order: 2,
            isLocked: false,
          },
          {
            title: "Implement CSS Animations",
            description: "Add smooth transitions and keyframe animations",
            order: 3,
            isLocked: false,
          },
        ],
      },
    },
    {
      title: "JavaScript Essentials",
      order: 2,
      trackId: frontendTrack.id,
      tasks: {
        create: [
          {
            title: "DOM Manipulation",
            description: "Create interactive elements using vanilla JavaScript",
            order: 1,
            isLocked: false,
          },
          {
            title: "Async JavaScript & Promises",
            description: "Implement API calls and handle asynchronous operations",
            order: 2,
            isLocked: false,
          },
          {
            title: "ES6+ Features",
            description: "Use modern JavaScript features like destructuring, spread, and arrow functions",
            order: 3,
            isLocked: false,
          },
        ],
      },
    },
    {
      title: "React Fundamentals",
      order: 3,
      trackId: frontendTrack.id,
      tasks: {
        create: [
          {
            title: "Setup React Development Environment",
            description: "Configure Vite and create first React component",
            order: 1,
            isLocked: false,
          },
          {
            title: "Build Component Library",
            description: "Create reusable UI components with props and state",
            order: 2,
            isLocked: false,
          },
          {
            title: "Implement React Hooks",
            description: "Use useState, useEffect, and custom hooks",
            order: 3,
            isLocked: false,
          },
          {
            title: "React Router Integration",
            description: "Add client-side routing to React application",
            order: 4,
            isLocked: false,
          },
        ],
      },
    },
    {
      title: "Next.js Advanced",
      order: 4,
      trackId: frontendTrack.id,
      tasks: {
        create: [
          {
            title: "Setup Next.js Project",
            description: "Initialize Next.js with TypeScript and configure structure",
            order: 1,
            isLocked: false,
          },
          {
            title: "Server-Side Rendering",
            description: "Implement SSR pages and API routes",
            order: 2,
            isLocked: false,
          },
          {
            title: "Static Site Generation",
            description: "Use getStaticProps and getStaticPaths for performance",
            order: 3,
            isLocked: false,
          },
          {
            title: "Authentication & Middleware",
            description: "Add NextAuth.js and implement protected routes",
            order: 4,
            isLocked: false,
          },
        ],
      },
    },
  ];

  // 3. BACKEND TRACK MODULES & TASKS
  const backendModules = [
    {
      title: "Node.js Fundamentals",
      order: 1,
      trackId: backendTrack.id,
      tasks: {
        create: [
          {
            title: "Setup Node.js Environment",
            description: "Install Node.js, npm, and configure development environment",
            order: 1,
            isLocked: false,
          },
          {
            title: "File System Operations",
            description: "Read, write, and manipulate files using Node.js fs module",
            order: 2,
            isLocked: false,
          },
          {
            title: "Event Loop & Streams",
            description: "Understand Node.js event-driven architecture",
            order: 3,
            isLocked: false,
          },
        ],
      },
    },
    {
      title: "Express.js Web Framework",
      order: 2,
      trackId: backendTrack.id,
      tasks: {
        create: [
          {
            title: "Create Express Server",
            description: "Setup Express server with middleware and routing",
            order: 1,
            isLocked: false,
          },
          {
            title: "RESTful API Design",
            description: "Build CRUD operations following REST principles",
            order: 2,
            isLocked: false,
          },
          {
            title: "Authentication & Authorization",
            description: "Implement JWT-based authentication and role-based access",
            order: 3,
            isLocked: false,
          },
          {
            title: "Database Integration",
            description: "Connect Express to PostgreSQL with Prisma ORM",
            order: 4,
            isLocked: false,
          },
        ],
      },
    },
    {
      title: "Go Programming Basics",
      order: 3,
      trackId: backendTrack.id,
      tasks: {
        create: [
          {
            title: "Go Environment Setup",
            description: "Install Go, configure GOPATH, and setup workspace",
            order: 1,
            isLocked: false,
          },
          {
            title: "Go Syntax & Types",
            description: "Learn Go's type system and basic syntax",
            order: 2,
            isLocked: false,
          },
          {
            title: "Goroutines & Channels",
            description: "Implement concurrent programming with goroutines",
            order: 3,
            isLocked: false,
          },
          {
            title: "Build REST API with Gin",
            description: "Create high-performance API using Gin framework",
            order: 4,
            isLocked: false,
          },
        ],
      },
    },
    {
      title: "Microservices Architecture",
      order: 4,
      trackId: backendTrack.id,
      tasks: {
        create: [
          {
            title: "Design Microservices",
            description: "Break down monolith into independent services",
            order: 1,
            isLocked: false,
          },
          {
            title: "Service Communication",
            description: "Implement inter-service communication with gRPC and REST",
            order: 2,
            isLocked: false,
          },
          {
            title: "API Gateway Setup",
            description: "Configure Kong or NGINX as API gateway",
            order: 3,
            isLocked: false,
          },
          {
            title: "Distributed Tracing",
            description: "Implement Jaeger for distributed system monitoring",
            order: 4,
            isLocked: false,
          },
        ],
      },
    },
  ];

  // 4. DEVOPS TRACK MODULES & TASKS
  const devopsModules = [
    {
      title: "Containerization Fundamentals",
      order: 1,
      trackId: devopsTrack.id,
      tasks: {
        create: [
          {
            title: "Docker Installation & Setup",
            description: "Install Docker and configure development environment",
            order: 1,
            isLocked: false,
          },
          {
            title: "Write Dockerfiles",
            description: "Create optimized Dockerfiles for multi-stage builds",
            order: 2,
            isLocked: false,
          },
          {
            title: "Docker Compose",
            description: "Orchestrate multi-container applications",
            order: 3,
            isLocked: false,
          },
          {
            title: "Container Registry Management",
            description: "Push and manage images in Docker Hub or private registry",
            order: 4,
            isLocked: false,
          },
        ],
      },
    },
    {
      title: "CI/CD Pipelines",
      order: 2,
      trackId: devopsTrack.id,
      tasks: {
        create: [
          {
            title: "GitHub Actions Setup",
            description: "Create automated workflows for testing and deployment",
            order: 1,
            isLocked: false,
          },
          {
            title: "Automated Testing",
            description: "Integrate unit tests, integration tests in CI pipeline",
            order: 2,
            isLocked: false,
          },
          {
            title: "Deployment Strategies",
            description: "Implement blue-green and canary deployments",
            order: 3,
            isLocked: false,
          },
          {
            title: "Infrastructure as Code",
            description: "Use Terraform to manage cloud resources",
            order: 4,
            isLocked: false,
          },
        ],
      },
    },
    {
      title: "Cloud Infrastructure",
      order: 3,
      trackId: devopsTrack.id,
      tasks: {
        create: [
          {
            title: "AWS Fundamentals",
            description: "Setup EC2, S3, and RDS instances",
            order: 1,
            isLocked: false,
          },
          {
            title: "Kubernetes Basics",
            description: "Deploy applications on Kubernetes cluster",
            order: 2,
            isLocked: false,
          },
          {
            title: "Load Balancing & Scaling",
            description: "Configure auto-scaling groups and load balancers",
            order: 3,
            isLocked: false,
          },
          {
            title: "Monitoring & Logging",
            description: "Setup Prometheus, Grafana, and ELK stack",
            order: 4,
            isLocked: false,
          },
        ],
      },
    },
    {
      title: "Security & Compliance",
      order: 4,
      trackId: devopsTrack.id,
      tasks: {
        create: [
          {
            title: "Container Security",
            description: "Implement security scanning and vulnerability assessment",
            order: 1,
            isLocked: false,
          },
          {
            title: "Secret Management",
            description: "Use HashiCorp Vault for secure secret storage",
            order: 2,
            isLocked: false,
          },
          {
            title: "Network Security",
            description: "Configure firewalls, VPC, and security groups",
            order: 3,
            isLocked: false,
          },
          {
            title: "Compliance Automation",
            description: "Automate compliance checks and auditing",
            order: 4,
            isLocked: false,
          },
        ],
      },
    },
  ];

  // 5. AI TRACK MODULES & TASKS
  const aiModules = [
    {
      title: "Machine Learning Fundamentals",
      order: 1,
      trackId: aiTrack.id,
      tasks: {
        create: [
          {
            title: "Python for Data Science",
            description: "Master NumPy, Pandas, and data manipulation",
            order: 1,
            isLocked: false,
          },
          {
            title: "Statistical Analysis",
            description: "Apply statistical methods and hypothesis testing",
            order: 2,
            isLocked: false,
          },
          {
            title: "Data Visualization",
            description: "Create visualizations using Matplotlib and Seaborn",
            order: 3,
            isLocked: false,
          },
          {
            title: "Exploratory Data Analysis",
            description: "Perform EDA on real-world datasets",
            order: 4,
            isLocked: false,
          },
        ],
      },
    },
    {
      title: "Deep Learning & Neural Networks",
      order: 2,
      trackId: aiTrack.id,
      tasks: {
        create: [
          {
            title: "TensorFlow Fundamentals",
            description: "Build neural networks using TensorFlow and Keras",
            order: 1,
            isLocked: false,
          },
          {
            title: "Convolutional Neural Networks",
            description: "Implement CNNs for image classification tasks",
            order: 2,
            isLocked: false,
          },
          {
            title: "Recurrent Neural Networks",
            description: "Build RNNs and LSTMs for sequence data",
            order: 3,
            isLocked: false,
          },
          {
            title: "Transfer Learning",
            description: "Use pre-trained models for custom tasks",
            order: 4,
            isLocked: false,
          },
        ],
      },
    },
    {
      title: "Natural Language Processing",
      order: 3,
      trackId: aiTrack.id,
      tasks: {
        create: [
          {
            title: "Text Preprocessing",
            description: "Clean and prepare text data for NLP models",
            order: 1,
            isLocked: false,
          },
          {
            title: "Sentiment Analysis",
            description: "Build sentiment classification model",
            order: 2,
            isLocked: false,
          },
          {
            title: "Named Entity Recognition",
            description: "Implement NER using spaCy and transformers",
            order: 3,
            isLocked: false,
          },
          {
            title: "Text Generation",
            description: "Create language model using GPT architecture",
            order: 4,
            isLocked: false,
          },
        ],
      },
    },
    {
      title: "AI Deployment & MLOps",
      order: 4,
      trackId: aiTrack.id,
      tasks: {
        create: [
          {
            title: "Model Deployment",
            description: "Deploy ML models using Flask/FastAPI and Docker",
            order: 1,
            isLocked: false,
          },
          {
            title: "Model Monitoring",
            description: "Implement drift detection and performance monitoring",
            order: 2,
            isLocked: false,
          },
          {
            title: "A/B Testing for Models",
            description: "Setup experiments to compare model performance",
            order: 3,
            isLocked: false,
          },
          {
            title: "ML Pipeline Automation",
            description: "Build automated ML pipelines with Airflow or Kubeflow",
            order: 4,
            isLocked: false,
          },
        ],
      },
    },
  ];

  // Create all modules and tasks
  await Promise.all(frontendModules.map(module => prisma.module.create({ data: module })));
  await Promise.all(backendModules.map(module => prisma.module.create({ data: module })));
  await Promise.all(devopsModules.map(module => prisma.module.create({ data: module })));
  await Promise.all(aiModules.map(module => prisma.module.create({ data: module })));

  // 6. SAMPLE INTERNS
  const sampleInterns = [
    {
      email: "alice.johnson@example.com",
      password: "hashedpassword123",
      firstName: "Alice",
      lastName: "Johnson",
      role: "INTERN",
      emailVerified: true,
      department: "FRONTEND",
      status: "ACTIVE",
      trackId: frontendTrack.id,
    },
    {
      email: "bob.smith@example.com",
      password: "hashedpassword123",
      firstName: "Bob",
      lastName: "Smith",
      role: "INTERN",
      emailVerified: true,
      department: "BACKEND",
      status: "ACTIVE",
      trackId: backendTrack.id,
    },
    {
      email: "carol.williams@example.com",
      password: "hashedpassword123",
      firstName: "Carol",
      lastName: "Williams",
      role: "INTERN",
      emailVerified: true,
      department: "DEVOPS",
      status: "ACTIVE",
      trackId: devopsTrack.id,
    },
    {
      email: "david.brown@example.com",
      password: "hashedpassword123",
      firstName: "David",
      lastName: "Brown",
      role: "INTERN",
      emailVerified: true,
      department: "AI",
      status: "ACTIVE",
      trackId: aiTrack.id,
    },
  ];

  // Create sample interns and their profiles
  const createdUsers = await Promise.all(
    sampleInterns.map(intern => 
      prisma.user.upsert({
        where: { email: intern.email },
        update: {
          password: intern.password,
          firstName: intern.firstName,
          lastName: intern.lastName,
          role: intern.role,
          emailVerified: intern.emailVerified,
        },
        create: {
          email: intern.email,
          password: intern.password,
          firstName: intern.firstName,
          lastName: intern.lastName,
          role: intern.role,
          emailVerified: intern.emailVerified,
        }
      })
    )
  );

  // Create intern profiles for each user
  await Promise.all(
    createdUsers.map((user, index) => 
      prisma.internProfile.upsert({
        where: { userId: user.id },
        update: {
          department: sampleInterns[index].department,
          startDate: new Date(),
          status: sampleInterns[index].status,
          trackId: sampleInterns[index].trackId,
        },
        create: {
          userId: user.id,
          department: sampleInterns[index].department,
          startDate: new Date(),
          status: sampleInterns[index].status,
          trackId: sampleInterns[index].trackId,
        }
      })
    )
  );

  // 7. SAMPLE DOCUMENTATION
  const sampleDocumentation = [
    {
      title: "Getting Started with the Platform",
      content: `
        <h2>Welcome to the Intern Onboarding Platform!</h2>
        <p>This guide will help you get started with your internship journey.</p>
        
        <h3>1. Account Setup</h3>
        <p>After registering, verify your email address and complete your profile setup.</p>
        
        <h3>2. Dashboard Navigation</h3>
        <p>Your dashboard shows your assigned tracks, current progress, and upcoming tasks.</p>
        
        <h3>3. Learning Resources</h3>
        <p>Access documentation and learning paths from the navigation menu.</p>
        
        <h3>4. Submissions</h3>
        <p>Submit your work through the submission dashboard and track review status.</p>
      `,
      category: "getting-started",
      order: 1,
      isPublished: true,
      authorId: createdUsers[0].id,
    },
    {
      title: "Development Environment Setup",
      content: `
        <h2>Setting Up Your Development Environment</h2>
        
        <h3>Prerequisites</h3>
        <ul>
          <li>Node.js (v18 or higher)</li>
          <li>Git</li>
          <li>VS Code or your preferred IDE</li>
        </ul>
        
        <h3>Installation Steps</h3>
        <ol>
          <li>Install Node.js from the official website</li>
          <li>Configure Git with your name and email</li>
          <li>Clone the project repository</li>
          <li>Install dependencies with npm install</li>
        </ol>
        
        <h3>Verification</h3>
        <p>Run <code>node --version</code> and <code>npm --version</code> to verify installation.</p>
      `,
      category: "setup",
      order: 1,
      isPublished: true,
      authorId: createdUsers[0].id,
    },
    {
      title: "Code Review Best Practices",
      content: `
        <h2>Code Review Guidelines</h2>
        
        <h3>Before Submitting</h3>
        <ul>
          <li>Run tests and ensure all pass</li>
          <li>Follow the project's code style guidelines</li>
          <li>Add meaningful commit messages</li>
          <li>Document any breaking changes</li>
        </ul>
        
        <h3>During Review</h3>
        <ul>
          <li>Be constructive and specific in feedback</li>
          <li>Focus on code quality and maintainability</li>
          <li>Suggest improvements rather than just pointing out issues</li>
        </ul>
        
        <h3>After Review</h3>
        <p>Address feedback promptly and re-submit for final approval.</p>
      `,
      category: "best-practices",
      order: 1,
      isPublished: true,
      authorId: createdUsers[0].id,
    },
    {
      title: "Git Workflow Guide",
      content: `
        <h2>Git Workflow for Interns</h2>
        
        <h3>Branching Strategy</h3>
        <p>We use a feature branch workflow. Create a new branch for each task.</p>
        
        <h3>Common Commands</h3>
        <ul>
          <li><code>git checkout -b feature/task-name</code> - Create new branch</li>
          <li><code>git add .</code> - Stage changes</li>
          <li><code>git commit -m "description"</code> - Commit changes</li>
          <li><code>git push origin feature/task-name</code> - Push to remote</li>
        </ul>
        
        <h3>Resolving Conflicts</h3>
        <p>When conflicts occur, communicate with your team and resolve them carefully.</p>
      `,
      category: "guides",
      order: 1,
      isPublished: true,
      authorId: createdUsers[0].id,
    },
  ];

  const createdDocumentation = await Promise.all(
    sampleDocumentation.map(doc =>
      prisma.documentation.create({ data: doc })
    )
  );

  // 8. SAMPLE LEARNING PATHS
  const frontendLearningPath = await prisma.learningPath.create({
    data: {
      title: "Frontend Development Fundamentals",
      description: "Master the fundamentals of modern frontend development with React and Next.js",
      department: "FRONTEND",
      difficulty: "beginner",
      estimatedHours: 20,
      isPublished: true,
      steps: {
        create: [
          {
            title: "HTML & CSS Basics",
            description: "Learn the building blocks of web pages",
            content: `
              <h2>HTML Fundamentals</h2>
              <p>HTML provides the structure of web pages using semantic elements.</p>
              
              <h3>Key Concepts</h3>
              <ul>
                <li>Semantic HTML5 elements</li>
                <li>Document structure</li>
                <li>Forms and inputs</li>
              </ul>
              
              <h2>CSS Styling</h2>
              <p>CSS controls the presentation and layout of HTML elements.</p>
              
              <h3>Essential Properties</h3>
              <ul>
                <li>Box model (margin, padding, border)</li>
                <li>Flexbox and Grid layouts</li>
                <li>Responsive design with media queries</li>
              </ul>
            `,
            order: 0,
            resources: [
              "https://developer.mozilla.org/en-US/docs/Web/HTML",
              "https://developer.mozilla.org/en-US/docs/Web/CSS",
            ],
            type: "tutorial",
            estimatedMinutes: 45,
          },
          {
            title: "JavaScript Fundamentals",
            description: "Understand core JavaScript concepts",
            content: `
              <h2>JavaScript Basics</h2>
              <p>JavaScript brings interactivity to web pages.</p>
              
              <h3>Variables and Data Types</h3>
              <ul>
                <li>let, const, and var</li>
                <li>Primitive types (string, number, boolean)</li>
                <li>Objects and arrays</li>
              </ul>
              
              <h3>Functions</h3>
              <ul>
                <li>Function declarations and expressions</li>
                <li>Arrow functions</li>
                <li>Parameters and return values</li>
              </ul>
              
              <h3>DOM Manipulation</h3>
              <p>Learn to select and modify HTML elements using JavaScript.</p>
            `,
            order: 1,
            resources: [
              "https://developer.mozilla.org/en-US/docs/Web/JavaScript",
              "https://javascript.info/",
            ],
            type: "tutorial",
            estimatedMinutes: 60,
          },
          {
            title: "React Introduction",
            description: "Get started with React components",
            content: `
              <h2>What is React?</h2>
              <p>React is a JavaScript library for building user interfaces.</p>
              
              <h3>Key Concepts</h3>
              <ul>
                <li>Components - Building blocks of React apps</li>
                <li>JSX - HTML-like syntax in JavaScript</li>
                <li>Props - Passing data to components</li>
                <li>State - Managing component data</li>
              </ul>
              
              <h3>Your First Component</h3>
              <pre><code>function Welcome() {
  return <h1>Hello, World!</h1>;
}</code></pre>
            `,
            order: 2,
            resources: [
              "https://react.dev/learn",
              "https://reactjs.org/docs/getting-started.html",
            ],
            type: "tutorial",
            estimatedMinutes: 45,
          },
          {
            title: "State Management with Hooks",
            description: "Learn useState and useEffect hooks",
            content: `
              <h2>React Hooks</h2>
              <p>Hooks let you use state and other React features in functional components.</p>
              
              <h3>useState Hook</h3>
              <pre><code>const [count, setCount] = useState(0);</code></pre>
              
              <h3>useEffect Hook</h3>
              <p>Handle side effects like data fetching and subscriptions.</p>
              
              <h3>Custom Hooks</h3>
              <p>Create reusable stateful logic with custom hooks.</p>
            `,
            order: 3,
            resources: [
              "https://react.dev/reference/react",
              "https://react.dev/learn/state-a-components-memory",
            ],
            type: "tutorial",
            estimatedMinutes: 50,
          },
        ],
      },
    },
  });

  const backendLearningPath = await prisma.learningPath.create({
    data: {
      title: "Backend Development with Node.js",
      description: "Build scalable backend services with Node.js and Express",
      department: "BACKEND",
      difficulty: "intermediate",
      estimatedHours: 25,
      isPublished: true,
      steps: {
        create: [
          {
            title: "Node.js Fundamentals",
            description: "Understand Node.js runtime and module system",
            content: `
              <h2>What is Node.js?</h2>
              <p>Node.js is a JavaScript runtime built on Chrome's V8 engine.</p>
              
              <h3>Key Features</h3>
              <ul>
                <li>Event-driven, non-blocking I/O</li>
                <li>Single-threaded but highly scalable</li>
                <li>NPM ecosystem with thousands of packages</li>
              </ul>
              
              <h3>Module System</h3>
              <p>Learn CommonJS and ES6 module systems for code organization.</p>
            `,
            order: 0,
            resources: [
              "https://nodejs.org/en/docs/",
              "https://www.npmjs.com/",
            ],
            type: "tutorial",
            estimatedMinutes: 40,
          },
          {
            title: "Express.js Framework",
            description: "Build RESTful APIs with Express",
            content: `
              <h2>Express.js Basics</h2>
              <p>Express is a minimal and flexible Node.js web application framework.</p>
              
              <h3>Setting Up Express</h3>
              <pre><code>const express = require('express');
const app = express();
app.listen(3000);</code></pre>
              
              <h3>Routing</h3>
              <p>Define routes for different HTTP methods and URL patterns.</p>
              
              <h3>Middleware</h3>
              <p>Use middleware for logging, authentication, and error handling.</p>
            `,
            order: 1,
            resources: [
              "https://expressjs.com/",
              "https://expressjs.com/en/guide/routing.html",
            ],
            type: "tutorial",
            estimatedMinutes: 55,
          },
          {
            title: "Database Integration",
            description: "Connect to PostgreSQL with Prisma",
            content: `
              <h2>Prisma ORM</h2>
              <p>Prisma is a next-generation ORM for Node.js and TypeScript.</p>
              
              <h3>Schema Definition</h3>
              <p>Define your data models in schema.prisma file.</p>
              
              <h3>Database Operations</h3>
              <ul>
                <li>CRUD operations with Prisma Client</li>
                <li>Relations and queries</li>
                <li>Migrations and schema management</li>
              </ul>
            `,
            order: 2,
            resources: [
              "https://www.prisma.io/docs",
              "https://www.prisma.io/docs/getting-started",
            ],
            type: "tutorial",
            estimatedMinutes: 60,
          },
          {
            title: "Authentication & Security",
            description: "Implement JWT authentication",
            content: `
              <h2>Authentication Basics</h2>
              <p>Secure your API with JWT (JSON Web Tokens).</p>
              
              <h3>JWT Structure</h3>
              <ul>
                <li>Header - Algorithm and token type</li>
                <li>Payload - User data and claims</li>
                <li>Signature - Cryptographic signature</li>
              </ul>
              
              <h3>Security Best Practices</h3>
              <ul>
                <li>Hash passwords with bcrypt</li>
                <li>Use HTTPS in production</li>
                <li>Implement rate limiting</li>
                <li>Validate and sanitize inputs</li>
              </ul>
            `,
            order: 3,
            resources: [
              "https://jwt.io/introduction",
              "https://www.npmjs.com/package/jsonwebtoken",
            ],
            type: "tutorial",
            estimatedMinutes: 50,
          },
        ],
      },
    },
  });

  const devopsLearningPath = await prisma.learningPath.create({
    data: {
      title: "DevOps Fundamentals",
      description: "Learn containerization, CI/CD, and cloud deployment",
      department: "DEVOPS",
      difficulty: "beginner",
      estimatedHours: 18,
      isPublished: true,
      steps: {
        create: [
          {
            title: "Docker Basics",
            description: "Containerize applications with Docker",
            content: `
              <h2>What is Docker?</h2>
              <p>Docker is a platform for developing, shipping, and running applications in containers.</p>

              <h3>Key Concepts</h3>
              <ul>
                <li>Images - Read-only templates for containers</li>
                <li>Containers - Running instances of images</li>
                <li>Dockerfile - Recipe for building images</li>
                <li>Docker Compose - Multi-container orchestration</li>
              </ul>

              <h3>Basic Commands</h3>
              <pre><code>docker build -t myapp .
docker run -p 3000:3000 myapp
docker-compose up</code></pre>
            `,
            order: 0,
            resources: [
              "https://docs.docker.com/get-started/",
              "https://docs.docker.com/engine/reference/commandline/cli/",
            ],
            type: "tutorial",
            estimatedMinutes: 45,
          },
          {
            title: "CI/CD with GitHub Actions",
            description: "Automate testing and deployment",
            content: `
              <h2>Continuous Integration/Deployment</h2>
              <p>Automate your development workflow with GitHub Actions.</p>

              <h3>Workflow File</h3>
              <p>Define workflows in .github/workflows directory using YAML.</p>

              <h3>Common Steps</h3>
              <ul>
                <li>Checkout code</li>
                <li>Install dependencies</li>
                <li>Run tests</li>
                <li>Build application</li>
                <li>Deploy to production</li>
              </ul>
            `,
            order: 1,
            resources: [
              "https://docs.github.com/en/actions",
              "https://docs.github.com/en/actions/learn-github-actions",
            ],
            type: "tutorial",
            estimatedMinutes: 50,
          },
          {
            title: "Cloud Deployment",
            description: "Deploy applications to cloud platforms",
            content: `
              <h2>Deployment Options</h2>
              <p>Choose the right platform for your application needs.</p>

              <h3>Popular Platforms</h3>
              <ul>
                <li>Vercel - Frontend and serverless functions</li>
                <li>Netlify - Static sites and backend</li>
                <li>AWS - Full cloud infrastructure</li>
                <li>DigitalOcean - Simple cloud hosting</li>
              </ul>

              <h3>Deployment Checklist</h3>
              <ul>
                <li>Environment variables configuration</li>
                <li>Database connection setup</li>
                <li>Domain and SSL configuration</li>
                <li>Monitoring and logging</li>
              </ul>
            `,
            order: 2,
            resources: [
              "https://vercel.com/docs",
              "https://aws.amazon.com/getting-started/",
            ],
            type: "tutorial",
            estimatedMinutes: 40,
          },
        ],
      },
    },
  });

  // 9. SAMPLE LEARNING PATH PROGRESS FOR INTERNS
  // Assign learning paths to interns based on their department
  const learningPathAssignments = [
    { userId: createdUsers[0].id, pathId: frontendLearningPath.id }, // Alice -> Frontend
    { userId: createdUsers[1].id, pathId: backendLearningPath.id }, // Bob -> Backend
    { userId: createdUsers[2].id, pathId: devopsLearningPath.id }, // Carol -> DevOps
  ];

  const createdPathProgress = await Promise.all(
    learningPathAssignments.map(assignment =>
      prisma.pathProgress.create({
        data: {
          userId: assignment.userId,
          pathId: assignment.pathId,
          currentStep: 0,
          completedSteps: [],
          isCompleted: false,
        }
      })
    )
  );

  // Add some sample step progress for Alice (she's ahead)
  const aliceSteps = await prisma.learningPathStep.findMany({
    where: { pathId: frontendLearningPath.id },
    orderBy: { order: 'asc' }
  });

  if (aliceSteps.length > 0) {
    await prisma.stepProgress.create({
      data: {
        userId: createdUsers[0].id,
        stepId: aliceSteps[0].id,
        isCompleted: true,
        completedAt: new Date(),
        notes: "Great introduction to HTML and CSS fundamentals!",
      }
    });

    // Update Alice's path progress
    await prisma.pathProgress.update({
      where: { id: createdPathProgress[0].id },
      data: {
        completedSteps: [aliceSteps[0].order],
        currentStep: 1,
      }
    });
  }

  const [frontendStepsCount, backendStepsCount, devopsStepsCount] = await Promise.all([
    prisma.learningPathStep.count({ where: { pathId: frontendLearningPath.id } }),
    prisma.learningPathStep.count({ where: { pathId: backendLearningPath.id } }),
    prisma.learningPathStep.count({ where: { pathId: devopsLearningPath.id } }),
  ]);

  console.log("✅ Comprehensive seeding completed!");
  console.log(`📊 Created ${frontendModules.length} Frontend modules`);
  console.log(`⚙️ Created ${backendModules.length} Backend modules`);
  console.log(`🔧 Created ${devopsModules.length} DevOps modules`);
  console.log(`🤖 Created ${aiModules.length} AI modules`);
  console.log(`📚 Created ${createdDocumentation.length} documentation`);
  console.log(`📚 Created ${frontendStepsCount} frontend learning path steps`);
  console.log(`📚 Created ${backendStepsCount} backend learning path steps`);
  console.log(`📚 Created ${devopsStepsCount} devops learning path steps`);
}

main()
  .catch((e) => {
    console.error("❌ Error while seeding:", e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });