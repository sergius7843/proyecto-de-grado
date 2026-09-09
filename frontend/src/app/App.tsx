import { AppShell } from "../components/layout/AppShell";
import { EvidenceScreen } from "../components/evidence/EvidenceScreen";
import { EvaluationScreen } from "../components/evaluations/EvaluationScreen";
import { LearningPathScreen } from "../components/lessons/LearningPathScreen";
import { getDefaultModule, LessonPage } from "../components/lessons/LessonPage";
import { Esp32Pinout, esp32Pins } from "../components/pinout/Esp32Pinout";
import { PracticeCatalogScreen } from "../components/practices/PracticeCatalogScreen";
import { PracticeConfigurator } from "../components/practices/PracticeConfigurator";
import { StudentReportScreen } from "../components/reports/StudentReportScreen";
import { ModeSelection } from "../components/screens/ModeSelection";
import { PlaceholderScreen } from "../components/screens/PlaceholderScreen";
import { StudentHome } from "../components/screens/StudentHome";
import { TeacherHome } from "../components/screens/TeacherHome";
import { SignalsLearningScreen } from "../components/signals/SignalsLearningScreen";
import { GpioLearningScreen } from "../components/gpio/GpioLearningScreen";
import { AdcLearningScreen } from "../components/adc/AdcLearningScreen";
import { PwmLearningScreen } from "../components/pwm/PwmLearningScreen";
import { PresentationScreen } from "../components/presentations/PresentationScreen";
import { SignalComparisonScreen } from "../components/visuals/SignalComparisonScreen";
import { getLearningModule } from "../content/modules";
import { useSessionStore } from "../state/sessionStore";

function App() {
  const {
    session,
    selectMode,
    changeView,
    selectLevel,
    selectPin,
    selectPractice,
    updatePracticeParameter,
    setPracticeValidation,
    setGeneratedCode,
    clearPracticeSession,
    setPinFilter,
    updateGpioLearning,
    updateAdcLearning,
    updatePwmLearning,
    passEvaluation,
    markEvaluationForReview,
    startInstructionalLevel,
    recordInstructionalAttempt,
    completeInstructionalLevel,
    resetMode
  } = useSessionStore();
  const selectedPin = esp32Pins.find((pin) => pin.id === session.selectedPinId);
  const activeLearningModule = getLearningModule(session.activeModule) ?? getDefaultModule();

  if (!session.mode) {
    return <ModeSelection onSelectMode={selectMode} />;
  }

  const workspace = (() => {
    if (session.view === "home") {
      return session.mode === "student" ? (
        <StudentHome selectedPin={selectedPin} session={session} onNavigate={changeView} onSelectLevel={selectLevel} />
      ) : (
        <TeacherHome onNavigate={changeView} />
      );
    }

    if (session.view === "pinout") {
      return (
        <Esp32Pinout
          selectedPinId={session.selectedPinId}
          filter={session.pinFilter}
          onSelectPin={selectPin}
          onSetFilter={setPinFilter}
        />
      );
    }

    if (session.view === "learning-path") {
      return <LearningPathScreen mode={session.mode} session={session} onSelectLevel={selectLevel} />;
    }

    if (session.view === "module") {
      if (session.activeModule === "gpio") {
        return (
          <GpioLearningScreen
            session={session}
            onSelectLevel={selectLevel}
            onSelectPin={selectPin}
            onUpdateGpioState={updateGpioLearning}
            onStartLevel={startInstructionalLevel}
            onRecordAttempt={recordInstructionalAttempt}
            onCompleteLevel={completeInstructionalLevel}
            onOpenPractice={selectPractice}
          />
        );
      }
      if (session.activeModule === "adc") {
        return (
          <AdcLearningScreen
            session={session}
            onSelectLevel={selectLevel}
            onSelectPin={selectPin}
            onUpdateAdcState={updateAdcLearning}
            onStartLevel={startInstructionalLevel}
            onRecordAttempt={recordInstructionalAttempt}
            onCompleteLevel={completeInstructionalLevel}
            onOpenPractice={selectPractice}
          />
        );
      }
      if (session.activeModule === "pwm") {
        return (
          <PwmLearningScreen
            session={session}
            onSelectLevel={selectLevel}
            onSelectPin={selectPin}
            onUpdatePwmState={updatePwmLearning}
            onUpdateAdcState={updateAdcLearning}
            onStartLevel={startInstructionalLevel}
            onRecordAttempt={recordInstructionalAttempt}
            onCompleteLevel={completeInstructionalLevel}
            onOpenPractice={selectPractice}
          />
        );
      }
      return (
        <LessonPage
          mode={session.mode}
          module={activeLearningModule}
          session={session}
          onSelectLevel={selectLevel}
          onPassEvaluation={passEvaluation}
          onReviewEvaluation={markEvaluationForReview}
          onOpenPractice={selectPractice}
        />
      );
    }

    if (session.view === "practices") {
      return <PracticeCatalogScreen onSelectPractice={selectPractice} />;
    }

    if (session.view === "practice-configurator") {
      return (
        <PracticeConfigurator
          selectedPracticeId={session.practiceSession.selectedPracticeId}
          instructionalLevel={session.activeLevel}
          parameters={session.practiceSession.selectedPracticeParameters}
          validationResult={session.practiceSession.validationResult}
          generatedFiles={session.practiceSession.generatedFiles}
          codeTrace={session.practiceSession.codeTrace}
          lastGeneratedAt={session.practiceSession.lastGeneratedAt}
          onBack={clearPracticeSession}
          onUpdateParameter={updatePracticeParameter}
          onSetValidation={setPracticeValidation}
          onSetGeneratedCode={setGeneratedCode}
        />
      );
    }

    if (session.view === "evaluations") {
      return (
        <EvaluationScreen
          session={session}
          onSelectLevel={selectLevel}
          onPassEvaluation={passEvaluation}
          onReviewEvaluation={markEvaluationForReview}
        />
      );
    }

    if (session.view === "evidence") {
      return <EvidenceScreen />;
    }

    if (session.view === "student-report") {
      return session.mode === "student" ? (
        <StudentReportScreen session={session} />
      ) : (
        <PlaceholderScreen mode={session.mode} view={session.view} activeModule={session.activeModule} />
      );
    }

    if (session.view === "presentations") {
      return session.mode === "teacher" ? (
        <PresentationScreen />
      ) : (
        <PlaceholderScreen mode={session.mode} view={session.view} activeModule={session.activeModule} />
      );
    }

    if (session.view === "signals") {
      return session.activeModule === "signals" ? (
        <SignalsLearningScreen
          session={session}
          onSelectLevel={selectLevel}
          onStartLevel={startInstructionalLevel}
          onRecordAttempt={recordInstructionalAttempt}
          onCompleteLevel={completeInstructionalLevel}
        />
      ) : (
        <SignalComparisonScreen />
      );
    }

    return <PlaceholderScreen mode={session.mode} view={session.view} activeModule={session.activeModule} />;
  })();

  return (
    <AppShell session={session} selectedPin={selectedPin} onNavigate={changeView} onSelectLevel={selectLevel} onResetMode={resetMode}>
      {workspace}
    </AppShell>
  );
}

export default App;
