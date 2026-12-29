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

export interface CommandExecutionArgs
{
    onNewStdErrData?: (data: string) => void;
    onNewStdOutData?: (data: string) => void;
    stdin?: string;
    workingDirectory?: string;
}

export enum FileType
{
    Directory,
    RegularFile,
}

export interface FileStatus
{
    gid: number;
    mode: number;
    type: FileType;
    uid: number;
}

export interface MachineConnection
{
    Close(): void;
    CreateDirectory(directoryPath: string): Promise<void>;
    CreateTempDirectory(): Promise<string>;
    ExecuteCommand(command: string[], args: CommandExecutionArgs): Promise<number>;
    ListDirectoryContents(directoryPath: string): Promise<string[]>;
    QueryFileStatus(filePath: string): Promise<FileStatus>;
    ReadFile(filePath: string): Promise<Buffer>;
    RemoveDirectory(directoryPath: string): Promise<void>;
    UnlinkFile(filePath: string): Promise<void>;
    WriteFile(filePath: string, content: Buffer, mode?: number): Promise<void>;
}