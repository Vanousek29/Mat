import { useEffect } from 'react';
import { useRoute } from './router';
import { useApplyTheme } from './theme/useTheme';
import { AchievementToast } from './components/ui';
import { settingsStore, useStore } from './store/storage';
import { Home } from './screens/Home';
import { NewGame } from './screens/NewGame';
import { GameScreen } from './screens/Game';
import { PuzzleList, PuzzleScreen, Rush } from './screens/Puzzles';
import { AnalysisScreen } from './screens/Analysis';
import { ReviewScreen } from './screens/Review';
import { Online } from './screens/Online';
import { Styles } from './screens/Styles';
import { Profile } from './screens/Profile';
import { Editor } from './screens/Editor';
import { LearnHub, LessonScreen, OpeningScreen } from './screens/Learn';
import { Campaign, History } from './screens/Career';
import { CustomBotEditor } from './screens/CustomBot';

export default function App() {
  useApplyTheme();
  const s = useStore(settingsStore);
  useEffect(() => {
    document.documentElement.lang = s.lang;
  }, [s.lang]);
  const [page = '', arg, arg2] = useRoute();
  return (
    <div className="app">
      {route(page, arg, arg2)}
      <AchievementToast />
    </div>
  );
}

function route(page: string, arg?: string, arg2?: string) {
  switch (page) {
    case 'new':
      return <NewGame mode={arg === 'local' ? 'local' : 'bot'} />;
    case 'game':
      return <GameScreen id={arg ?? ''} />;
    case 'puzzles':
      return <PuzzleList />;
    case 'puzzle':
      return <PuzzleScreen key={(arg ?? '') + (arg2 ?? '')} id={arg ?? ''} theme={arg2} />;
    case 'rush':
      return <Rush />;
    case 'analysis':
      return <AnalysisScreen id={arg} />;
    case 'analysisfen':
      return <AnalysisScreen fen={arg} />;
    case 'review':
      return <ReviewScreen id={arg ?? ''} />;
    case 'online':
      return <Online />;
    case 'styles':
      return <Styles />;
    case 'profile':
      return <Profile />;
    case 'editor':
      return <Editor />;
    case 'learn':
      return <LearnHub />;
    case 'lesson':
      return <LessonScreen id={arg ?? ''} />;
    case 'opening':
      return <OpeningScreen key={arg} id={arg ?? ''} />;
    case 'campaign':
      return <Campaign />;
    case 'history':
      return <History />;
    case 'custombot':
      return <CustomBotEditor key={arg ?? 'new'} id={arg} />;
    default:
      return <Home />;
  }
}
