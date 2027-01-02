import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import { useEffect } from "react";
import { trackPageView } from "@/lib/analytics";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import CategoryPage from "./pages/CategoryPage";
import ProductReview from "./pages/ProductReview";
import ComparisonPage from "./pages/ComparisonPage";
import AllReviews from "./pages/AllReviews";
import AllComparisons from "./pages/AllComparisons";
import About from "./pages/About";
import HairTypePage from "./pages/HairTypePage";
import HairQuiz from "./pages/HairQuiz";
import HowWeTest from "./pages/HowWeTest";
import Privacy from "./pages/Privacy";

function Router() {
  const [location] = useLocation();
  useEffect(() => { trackPageView(location); }, [location]);
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/reviews" component={AllReviews} />
      <Route path="/comparisons" component={AllComparisons} />
      <Route path="/about" component={About} />
      <Route path="/category/:slug" component={CategoryPage} />
      <Route path="/review/:slug" component={ProductReview} />
      <Route path="/comparison/:slug" component={ComparisonPage} />
      <Route path="/hair-type/:slug" component={HairTypePage} />
      <Route path="/hair-quiz" component={HairQuiz} />
      <Route path="/how-we-test" component={HowWeTest} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
