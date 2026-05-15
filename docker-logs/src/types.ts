/**
 * pi-docker-logs — Types
 */

export interface DockerLogsConfig {
  /** Default number of lines to tail */
  tail: number;
}

export const DEFAULT_CONFIG: DockerLogsConfig = {
  tail: 200,
};
