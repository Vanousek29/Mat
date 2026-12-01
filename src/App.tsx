import { useRoute } from './router';
import { useApplyTheme } from './theme/useTheme';
import { Home } from './screens/Home';
import { NewGame } from './screens/NewGame';
import { GameScreen } from './screens/Game';
import { PuzzleList, PuzzleScreen } from './screens/Puzzles';
import { AnalysisScreen } from './screens/Analysis';
import { Online } from './screens/Online';
import { Styles } from './screens/Styles';
import { Profile } from './screens/Profile';

export default function App() {
  useApplyTheme();
  const [page = '', arg] = useRoute();
  return <div className="app">{route(page, arg)}</div>;
}

function route(page: string, arg?: string) {
  switch (page) {
    case 'new':
      return <NewGame mode={arg === 'local' ? 'local' : 'bot'} />;
    case 'game':
      return <GameScreen id={arg ?? ''} />;
    case 'puzzles':
      return <PuzzleList />;
    case 'puzzle':
      return <PuzzleScreen id={arg ?? ''} />;
    case 'analysis':
      return <AnalysisScreen id={arg} />;
    case 'online':
      return <Online />;
    case 'styles':
      return <Styles />;
    case 'profile':
      return <Profile />;
    default:
      return <Home />;
  }
}
