/**
 * pi-docker-logs — Docker Log Gateway
 *
 * Tools: docker_container_logs, docker_worker_logs, docker_container_list
 * Config: .dockerlogs.yml
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { containerLogsTool, workerLogsTool, listContainersTool } from "./tools/logs";

export default function (pi: ExtensionAPI) {
  pi.registerTool(containerLogsTool);
  pi.registerTool(workerLogsTool);
  pi.registerTool(listContainersTool);
}
