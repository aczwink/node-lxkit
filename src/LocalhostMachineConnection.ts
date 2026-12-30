/**
 * node-lxkit
 * Copyright (C) 2026 Amir Czwink (amir130@hotmail.de)
 * 
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * 
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 * 
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * */
import child_process from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { CommandExecutionArgs, FileStatus, FileType, MachineConnection } from "./model/MachineConnection";
import { Readable } from "stream";

export class LocalhostMachineConnection implements MachineConnection
{
    //Public methods
    public Close(): void
    {
    }

    public async CreateDirectory(directoryPath: string): Promise<void>
    {
        await fs.promises.mkdir(directoryPath);
    }

    public async CreateTempDirectory(): Promise<string>
    {
        const prefix = path.join(os.tmpdir(), "node-lxkit-");
        return await fs.promises.mkdtemp(prefix);
    }
    
    public async ExecuteCommand(command: string[], args: CommandExecutionArgs)
    {
        const childProcess = this.CreateChildProcess(command, args.workingDirectory);

        if(args.onNewStdErrData !== undefined)
        {
            childProcess.stderr.setEncoding("utf-8");
            childProcess.stderr.on("data", args.onNewStdErrData);
        }
        if(args.onNewStdOutData !== undefined)
        {
            childProcess.stdout.setEncoding("utf-8");
            childProcess.stdout.on("data", args.onNewStdOutData);
        }

        const exitCode = await this.ChildProcessToPromise(childProcess);

        return exitCode;
    }

    public async ListDirectoryContents(directoryPath: string): Promise<string[]>
    {
        return await fs.promises.readdir(directoryPath, "utf-8");
    }

    public async QueryFileStatus(filePath: string): Promise<FileStatus>
    {
        const stat = await fs.promises.stat(filePath);
        return {
            gid: stat.gid,
            mode: stat.mode,
            size: stat.size,
            type: stat.isDirectory() ? FileType.Directory : FileType.RegularFile,
            uid: stat.uid,
        };
    }

    public async ReadFile(filePath: string): Promise<Buffer>
    {
        return await fs.promises.readFile(filePath);
    }

    public async RemoveDirectory(directoryPath: string): Promise<void>
    {
        await fs.promises.rmdir(directoryPath);
    }

    public StreamFile(filePath: string): Readable
    {
        return fs.createReadStream(filePath);
    }

    public async UnlinkFile(filePath: string): Promise<void>
    {
        await fs.promises.unlink(filePath);
    }

    public async WriteFile(filePath: string, content: Buffer, mode?: number): Promise<void>
    {
        await fs.promises.writeFile(filePath, content, {
            mode
        });
    }

    //Private methods
    private ChildProcessToPromise(childProcess: child_process.ChildProcessWithoutNullStreams)
    {
        return new Promise<number>( (resolve, reject) => {
            childProcess.on("close", (code, _) => resolve(code!));
            childProcess.on("error", reject);
        });
    }

    private CreateChildProcess(command: string[], workingDirectory?: string)
    {
        const commandLine = command.join(" ");
        const childProcess = child_process.spawn(commandLine, [], {
            cwd: workingDirectory,
            //env: options.environmentVariables,
            //gid: auth.gid,
            shell: true,
            //uid: auth.uid,
        });

        /*if(sudo)
        {
            childProcess.stdin.setDefaultEncoding("utf-8");
            childProcess.stdin.write(this.sessionManager.password + "\n");
        }*/

        //this.processTracker.RegisterProcess(childProcess, commandLine);

        return childProcess;
    }
}