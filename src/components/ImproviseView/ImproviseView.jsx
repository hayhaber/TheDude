import { useEffect, useState } from 'react';
import { EmotionSelector } from '../EmotionSelector/EmotionSelector';
import { LickLibraryPanel } from '../LickLibraryPanel/LickLibraryPanel';
import { PhraseBuilderPanel } from '../PhraseBuilderPanel/PhraseBuilderPanel';
import { SoloCoachPanel } from '../SoloCoachPanel/SoloCoachPanel';
import { ARTISTS } from '../../music/licks';
import { useLanguage } from '../../i18n/LanguageContext';
import './ImproviseView.css';
import { Select } from '../ui/Select';
import { Segmented } from '../ui/controls';
import { JamPanel } from './JamPanel';
import { useInstrument } from '../../instruments/useInstrument';

const TABS = [
  { key: 'lick', labelKey: 'improvise.tab.lick' },
  { key: 'phrase', labelKey: 'improvise.tab.phrase' },
  { key: 'coach', labelKey: 'improvise.tab.coach' },
  { key: 'jam', labelKey: 'improvise.tab.jam' },
];

// Generates melodic content over whatever's currently active in Compose.
// Emotion and Artist are shared context across every generator here (Artist
// specifically drives Phrase Builder/Call & Response — the Lick Library tab
// below has its own independent artist FILTER, since browsing "all artists"
// is a valid filter state that wouldn't make sense for those generators),
// so both are pinned at the top rather than repeated per tab. Sub-tab
// choice is purely local UI state — nothing else in the app depends on
// which generator is showing.
export function ImproviseView({
  emotionKey,
  handleEmotionChange,
  selectedArtist,
  handleArtistChange,
  displayedLick,
  handleSelectLibraryLick,
  handlePlayLick,
  lickTempo,
  handleLickTempoChange,
  currentPosition,
  motifKind,
  handleMotifChange,
  playingNoteOrder,
  phrase,
  flatPhraseNotes,
  handleBuildPhrase,
  handlePlayPhrase,
  phrasePlayingOrder,
  callResponse,
  handleBuildCallResponse,
  handlePlayCall,
  handlePlayResponse,
  handlePlayCallAndResponse,
  crPlaying,
  progressionLength,
  soloCoachSubject,
  soloFeedback,
  handleAnalyzeSolo,
  jamSeed = null,
  onJamStage,
  onJamBack,
}) {
  // the bass has the Jam only (licks / phrases / solo coach are guitar)
  const { instrument } = useInstrument();
  const bass = instrument === 'bass';
  const [pick, setTab] = useState(jamSeed ? 'jam' : 'lick');
  const tab = bass ? 'jam' : pick;
  useEffect(() => {
    if (jamSeed) setTab('jam');
  }, [jamSeed]);
  const { t, lang } = useLanguage();

  return (
    <div className="improvise-view" dir={lang === 'he' ? 'rtl' : 'ltr'}>
      <div>
        <h1>{t('improvise.title')}</h1>
        <p className="subtitle">{t(bass ? 'jam.subtitleBass' : 'improvise.subtitle')}</p>
      </div>

      {/* the view switch, right under the title (v1.0.234: a segmented control) */}
      {!bass && (
      <Segmented
        className="improvise-tabs"
        ariaLabel={t('improvise.tabsLabel')}
        value={tab}
        onChange={setTab}
        options={TABS.map((x) => ({ value: x.key, label: t(x.labelKey) }))}
      />
      )}

      {tab !== 'jam' && (
      <div className="improvise-top-controls">
        <EmotionSelector emotionKey={emotionKey} onChange={handleEmotionChange} />

        <label className="improvise-field">
          {t('lickPanel.artistStyle')}
          <Select value={selectedArtist} onChange={(e) => handleArtistChange(e.target.value)}>
            {ARTISTS.map((artist) => (
              <option key={artist.key} value={artist.key}>
                {artist.name}
              </option>
            ))}
          </Select>
        </label>
      </div>
      )}

      {tab === 'jam' && <JamPanel key={(jamSeed?.n ?? 0) + instrument} instrument={bass ? 'bass' : 'guitar'} seed={jamSeed} onStage={onJamStage} onBack={onJamBack} />}

      {tab === 'lick' && (
        <LickLibraryPanel
          selectedLick={displayedLick}
          onSelectLick={handleSelectLibraryLick}
          onPlay={handlePlayLick}
          tempo={lickTempo}
          onTempoChange={handleLickTempoChange}
          motifKind={motifKind}
          onMotifChange={handleMotifChange}
          playingNoteOrder={playingNoteOrder}
        />
      )}

      {tab === 'phrase' && (
        <PhraseBuilderPanel
          disabled={!currentPosition || progressionLength === 0}
          phrase={phrase}
          flatPhraseNotes={flatPhraseNotes}
          onBuildPhrase={handleBuildPhrase}
          onPlayPhrase={handlePlayPhrase}
          phrasePlayingOrder={phrasePlayingOrder}
          callResponse={callResponse}
          onBuildCallResponse={handleBuildCallResponse}
          onPlayCall={handlePlayCall}
          onPlayResponse={handlePlayResponse}
          onPlayCallAndResponse={handlePlayCallAndResponse}
          crPlaying={crPlaying}
        />
      )}

      {tab === 'coach' && (
        <SoloCoachPanel
          disabled={!soloCoachSubject}
          subjectLabel={soloCoachSubject?.label ?? null}
          feedback={soloFeedback}
          onAnalyze={handleAnalyzeSolo}
        />
      )}
    </div>
  );
}
