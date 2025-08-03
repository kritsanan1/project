# Advanced AI Social Media Manager

A comprehensive web application leveraging AI to manage, schedule, and analyze social media posts across multiple platforms using the Ayrshare API.

## 🚀 Features

### Core Features
- **AI-Driven Content Suggestions**: Get intelligent recommendations for content optimization, hashtags, and posting times
- **Multi-Platform Posting**: Support for Facebook, Instagram, X (Twitter), LinkedIn, TikTok, Pinterest, Snapchat, and YouTube
- **Smart Scheduling**: Schedule posts for optimal engagement times
- **Real-Time Analytics**: Track performance metrics across all platforms
- **Team Collaboration**: Invite team members and manage permissions
- **Customizable Dashboard**: Personalized analytics and metrics display

### Technical Features
- **Modern Tech Stack**: Vite + React + TypeScript + Tailwind CSS
- **Secure Backend**: Supabase with PostgreSQL and Row-Level Security
- **AI Integration**: Machine learning-powered content optimization
- **Real-Time Updates**: Live analytics and performance tracking
- **Responsive Design**: Mobile-first approach with modern UI/UX

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Vite
- **Backend**: Supabase (PostgreSQL + Auth)
- **APIs**: Ayrshare Social Media API
- **State Management**: React Query, React Hook Form
- **Charts**: Recharts
- **Authentication**: Supabase Auth
- **Styling**: Tailwind CSS with custom components

## 📋 Prerequisites

Before you begin, ensure you have:

1. **Node.js** (v16 or higher)
2. **Supabase Account** - [Create one here](https://supabase.com)
3. **Ayrshare Account** - [Sign up here](https://ayrshare.com)

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd ai-social-media-manager
npm install
```

### 2. Environment Setup

1. Copy the environment template:
```bash
cp .env.example .env
```

2. Update `.env` with your credentials:
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Supabase Setup

1. Create a new Supabase project
2. Run the database migrations (see Database Schema section)
3. Configure Row-Level Security policies
4. Get your project URL and anon key from the Supabase dashboard

### 4. Ayrshare Setup

1. Sign up for an Ayrshare account
2. Get your API key from the dashboard
3. Connect your social media accounts
4. Store your API key in the app settings (after login)

### 5. Start Development

```bash
npm run dev
```

Visit `http://localhost:5173` to see the application.

## 📊 Database Schema

The application uses the following main tables:

- **users**: User accounts and API key storage
- **posts**: Social media posts and metadata
- **platforms**: Supported social media platforms
- **post_analytics**: Performance metrics and engagement data
- **ai_suggestions**: AI-generated content recommendations
- **teams**: Team management and collaboration
- **team_members**: Team member roles and permissions

## 🔧 Configuration

### Ayrshare API Integration

The app integrates with Ayrshare's unified social media API to:
- Post to multiple platforms simultaneously
- Schedule content for optimal times
- Retrieve analytics and engagement metrics
- Manage media uploads

### AI Features

The AI service provides:
- **Content Optimization**: Suggestions for improving post engagement
- **Hashtag Generation**: Relevant hashtags based on content analysis
- **Timing Recommendations**: Optimal posting times based on historical data
- **Performance Insights**: AI-driven analytics and recommendations

## 🎨 UI/UX Design

- **Modern Interface**: Clean, intuitive design with blue-white color palette
- **Responsive Layout**: Optimized for desktop, tablet, and mobile
- **Accessibility**: WCAG compliant with proper contrast ratios
- **Interactive Elements**: Smooth animations and micro-interactions

## 🔐 Security

- **Authentication**: Secure user authentication via Supabase Auth
- **Row-Level Security**: Database-level security policies
- **API Key Management**: Secure storage of third-party API keys
- **Data Encryption**: All sensitive data encrypted at rest and in transit

## 📈 Analytics & Reporting

Track key metrics including:
- Post engagement rates
- Reach and impressions
- Platform-specific performance
- Team collaboration metrics
- AI suggestion effectiveness

## 🤝 Team Collaboration

- **Role-Based Access**: Owner, Admin, Editor, and Viewer roles
- **Permission Management**: Granular control over team member capabilities
- **Activity Tracking**: Monitor team member actions and contributions
- **Collaborative Posting**: Multiple team members can create and schedule content

## 🚀 Deployment

### Production Build

```bash
npm run build
```

### Deploy to Netlify/Vercel

1. Connect your repository to your preferred hosting platform
2. Set environment variables in the hosting dashboard
3. Deploy with automatic builds on push

## 📚 API Documentation

### Ayrshare Integration

The app uses Ayrshare's REST API for:
- `/post` - Create and schedule posts
- `/history` - Retrieve post history
- `/analytics` - Get performance metrics
- `/delete` - Remove posts from platforms

### Internal API Structure

```typescript
// Post creation
interface PostData {
  content: string;
  platforms: string[];
  scheduleDate?: string;
  mediaUrls?: string[];
  profileKey?: string;
}

// AI Suggestions
interface AISuggestion {
  suggestion_type: 'content' | 'hashtags' | 'timing' | 'optimization';
  suggested_content: string;
  confidence_score: number;
  is_applied: boolean;
}
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Run E2E tests
npm run test:e2e
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: Check the `/docs` folder for detailed guides
- **Issues**: Report bugs via GitHub Issues
- **Discussions**: Join community discussions in GitHub Discussions
- **Email**: Contact support at support@example.com

## 🗺️ Roadmap

### Phase 1 (Current)
- ✅ Basic post creation and scheduling
- ✅ Multi-platform support
- ✅ Analytics dashboard
- ✅ AI content suggestions

### Phase 2 (Next)
- 🔄 Advanced team management
- 🔄 Content calendar view
- 🔄 Bulk post operations
- 🔄 Advanced AI features

### Phase 3 (Future)
- 📋 Social listening
- 📋 Competitor analysis
- 📋 Advanced reporting
- 📋 API for third-party integrations

---

Built with ❤️ using modern web technologies and AI-powered insights.