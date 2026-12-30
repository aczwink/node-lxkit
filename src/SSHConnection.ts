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
import crypto from "crypto";
import path from "path";
import ssh2 from "ssh2";
import { CommandExecutionArgs, FileStatus, FileType, MachineConnection } from "./model/MachineConnection";
import { GlobalInjector } from "@aczwink/acts-util-node";
import { CommandService } from "./services/CommandService";
import { Readable } from "stream";

export class SSHConnection implements MachineConnection
{
    constructor(private conn: ssh2.Client, private sftp: ssh2.SFTPWrapper, private password: string)
    {
    }

    //Public methods
    public Close(): void
    {
        this.conn.end();
    }

    public async CreateDirectory(directoryPath: string): Promise<void>
    {
        const attr = {};
        await new Promise<Error | null>( (resolve, reject) => {
            this.sftp.mkdir(directoryPath, attr, err => {
                if(err)
                    reject(err);
                else
                    resolve(null);
            });
        });
    }

    public async CreateTempDirectory(): Promise<string>
    {
        const directoryPath = path.join("/tmp", `node-lxkit-${crypto.randomUUID()}`);
        await this.CreateDirectory(directoryPath);
        return directoryPath;
    }

    public async ExecuteCommand(command: string[], args: CommandExecutionArgs)
    {
        const cmdSvc = GlobalInjector().Resolve(CommandService);
        const cmd = cmdSvc.CommandToString(command);

        const fullCommand = (args.workingDirectory !== undefined) ? `cd ${args.workingDirectory} && ${cmd.commandLine}` : cmd.commandLine;
        const channel = await this.ExecuteInteractiveCommand(fullCommand, cmd.sudo);

        if(args.stdin !== undefined)
            channel.stdin.write(args.stdin);

        const exitCode = await new Promise<number>( (resolve, reject) => {

            if(args.onNewStdErrData !== undefined)
            {
                channel.stderr.setEncoding("utf-8");
                channel.stderr.on("data", args.onNewStdErrData);
            }
            if(args.onNewStdOutData !== undefined)
            {
                channel.stdout.setEncoding("utf-8");
                channel.stdout.on("data", args.onNewStdOutData);
            }
            
            this.RegisterExitEvents(channel, resolve, reject);
        });

        return exitCode;
    }

    public async ListDirectoryContents(directoryPath: string): Promise<string[]>
    {
        const result = await new Promise<ssh2.FileEntry[]>( (resolve, reject) => {
            this.sftp.readdir(directoryPath, (err, list) => {
                if(err)
                    reject(err);
                else
                    resolve(list);
            });
        });
        return result.map(x => x.filename);
    }

    public async QueryFileStatus(filePath: string): Promise<FileStatus | null>
    {
        const stat = await new Promise<ssh2.Stats | null>( (resolve, reject) => {
            this.sftp.stat(filePath, (err, stats) => {
                if(err !== undefined)
                {
                    if((err as any).code === 2)
                        resolve(null);
                    else
                        reject(err);
                }
                else
                    resolve(stats);
            });
        });

        if(stat === null)
            return null;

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
        return await new Promise<Buffer>( (resolve, reject) => {
            this.sftp.readFile(filePath, (err, buffer) => {
                if(err)
                    reject(err);
                else
                    resolve(buffer);
            });
        });
    }

    public async RemoveDirectory(directoryPath: string): Promise<void>
    {
        return await new Promise<void>( (resolve, reject) => {
            this.sftp.rmdir(directoryPath, err => {
                if(err)
                    reject(err);
                else
                    resolve();
            });
        });
    }

    public StreamFile(remotePath: string): Readable
    {
        return this.sftp.createReadStream(remotePath);
    }

    public async UnlinkFile(filePath: string): Promise<void>
    {
        return new Promise<void>( (resolve, reject) => {
            this.sftp.unlink(filePath, err => {
                if(err)
                    reject(err);
                else
                    resolve();
            });
        });
    }

    public async WriteFile(filePath: string, content: Buffer, mode?: number): Promise<void>
    {
        const options = (mode === undefined) ? {} : { mode };
        return new Promise<void>( (resolve, reject) => {
            this.sftp.writeFile(filePath, content, options, err => {
                if(err)
                    reject(err);
                else
                    resolve();
            });
        });
    }

    //Private methods
    private async ExecuteInteractiveCommand(commandLine: string, asRoot?: boolean): Promise<ssh2.ClientChannel>
    {
        const channel = await new Promise<ssh2.ClientChannel>( (resolve, reject) => {
            this.conn.exec(commandLine, {
                //pty: hasSudo
            }, (err, channel) => {

                if(err)
                    reject(err);
                else
                    resolve(channel);
            });
        });

        if(asRoot === true)
            channel.stdin.write(this.password + "\n");

        return channel;
    }

    private RegisterExitEvents(channel: ssh2.ClientChannel, resolve: (value: number) => void, reject: (reason: any) => void)
    {
        channel.on("error", reject);
        channel.on("exit", code => resolve(code));
        channel.on("close", (code: any, signal: any) => resolve(code));
    }
}