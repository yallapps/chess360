import { createAudioPlayer } from 'expo-audio';

import { useSettings } from '@/state/settingsStore';
import { playSound, releaseSounds } from '../sounds';

const create = createAudioPlayer as jest.Mock;

beforeEach(() => {
  releaseSounds();
  create.mockClear();
});

it('plays the sound and reuses the same player', () => {
  useSettings.setState({ sounds: true });
  playSound('move');
  playSound('move');
  expect(create).toHaveBeenCalledTimes(1);
  const player = create.mock.results[0]!.value;
  expect(player.play).toHaveBeenCalledTimes(2);
});

it('stays silent when sound effects are disabled', () => {
  useSettings.setState({ sounds: false });
  playSound('capture');
  expect(create).not.toHaveBeenCalled();
});
