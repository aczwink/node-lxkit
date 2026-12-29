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

import { Injectable } from "@aczwink/acts-util-node";
import { DistroPackageManager } from "../DistroPackageManager";
import { CommandExecutor } from "../../services/CommandExecutor";
import { MachineConnection } from "../../model/MachineConnection";

@Injectable
export class PacmanPackageManager implements DistroPackageManager
{
    constructor(private commandExecutor: CommandExecutor)
    {
    }

    //Public methods
    public async InstallPackages(ctx: MachineConnection, packageNames: string[]): Promise<void>
    {
        await this.commandExecutor.ExecuteCommand(ctx, "sudo", "pacman", "--needed", "--noconfirm", "-S", ...packageNames);
    }

    public async IsPackageInstalled(ctx: MachineConnection, packageName: string): Promise<boolean>
    {
        return await this.commandExecutor.ExecuteCommand0Or1(ctx, "pacman", "-Q", packageName);
    }

    public async UninstallPackages(ctx: MachineConnection, packageNames: string[]): Promise<void>
    {
        await this.commandExecutor.ExecuteCommand(ctx, "sudo", "pacman", "--noconfirm", "-Rns", ...packageNames);
    }

    public async UpgradeAllInstalledPackages(ctx: MachineConnection): Promise<void>
    {
        await this.commandExecutor.ExecuteCommand(ctx, "sudo", "pacman", "--noconfirm", "-Sy", "archlinux-keyring");
        await this.commandExecutor.ExecuteCommand(ctx, "sudo", "pacman", "--noconfirm", "-Syu");
    }
}