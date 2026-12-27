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
import { MachineContext } from "../model/MachineContext";
import { CommandExecutor } from "./CommandExecutor";

type SystemServiceAction = "enable";

@Injectable
export class SystemDManager
{
    constructor(private commandExecutor: CommandExecutor)
    {
    }
    
    public EnableService(connection: MachineContext, serviceName: string)
    {
        return this.ExecuteServiceAction(connection, serviceName, "enable");
    }

    public async IsServiceEnabled(connection: MachineContext, serviceName: string)
    {
        const success = await this.commandExecutor.ExecuteCommand0Or1(connection, "systemctl", "is-enabled", serviceName + ".service");
        return success;
    }

    //Private methods
    private async ExecuteServiceAction(connection: MachineContext, serviceName: string, action: SystemServiceAction)
    {
        await this.commandExecutor.ExecuteCommand(connection, "sudo", "systemctl", action, serviceName + ".service");
    }
}